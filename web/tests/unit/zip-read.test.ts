import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import { downloadZip } from "client-zip";
import { readProject } from "../../shared/project-file.ts";
import { MAX_UNPACKED_BYTES, MAX_ZIP_ENTRIES, readZip } from "../../shared/zip-read.ts";

const text = (value: string): Uint8Array => new TextEncoder().encode(value);
const NOT_ZIP = /not a readable zip/;

/** An entry to write; the optional fields make it lie. */
interface Written {
  path: string;
  bytes: Uint8Array;
  deflate?: boolean;
  packed?: Uint8Array;
  method?: number;
  flags?: number;
  /** the unpacked size the headers state */
  claimed?: number;
}

/** A zip as an ordinary archiver writes it, CRCs left out. */
function buildZip(entries: Written[]): Uint8Array {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.path);
    const data = entry.packed ?? (entry.deflate ? deflateRawSync(entry.bytes) : entry.bytes);
    // From "flags" to "extra length": the same in both headers.
    const common = Buffer.alloc(26);
    common.writeUInt16LE(entry.flags ?? 0, 0);
    common.writeUInt16LE(entry.method ?? (entry.deflate ? 8 : 0), 2);
    common.writeUInt32LE(data.length, 12);
    common.writeUInt32LE(entry.claimed ?? entry.bytes.length, 16);
    common.writeUInt16LE(name.length, 20);
    const head = Buffer.alloc(4);
    head.writeUInt32LE(0x04034b50);
    local.push(head, Buffer.alloc(2), common.subarray(0, 24), name, Buffer.from(data));
    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50);
    common.copy(record, 8, 0, 24);
    record.writeUInt32LE(offset, 42);
    central.push(record, name);
    offset += 30 + name.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...local, directory, end]));
}

test("reads stored and deflated entries and skips directories", async () => {
  const long = text("abc ".repeat(1000));
  const archive = buildZip([
    { path: "folder/", bytes: new Uint8Array() },
    { path: "folder/stored.txt", bytes: text("kept as is") },
    { path: "folder/deflated.txt", bytes: long, deflate: true },
    { path: "empty.txt", bytes: new Uint8Array() },
  ]);
  assert.deepEqual(await readZip(archive), [
    { path: "folder/stored.txt", bytes: text("kept as is") },
    { path: "folder/deflated.txt", bytes: long },
    { path: "empty.txt", bytes: new Uint8Array() },
  ]);
});

test("reads what client-zip writes, with sizes after the data", async () => {
  const blob = await downloadZip([{ name: "a.txt", input: text("hello") }]).arrayBuffer();
  assert.deepEqual(await readZip(new Uint8Array(blob)), [{ path: "a.txt", bytes: text("hello") }]);
});

test("rejects what is not a zip or is cut short", async () => {
  const archive = buildZip([{ path: "a.txt", bytes: text("hello".repeat(50)), deflate: true }]);
  await assert.rejects(readZip(new Uint8Array()), NOT_ZIP);
  await assert.rejects(readZip(text("just some text, long enough to hold an end record")), NOT_ZIP);
  for (const length of [10, 40, archive.length - 1]) {
    await assert.rejects(readZip(archive.subarray(0, length)), NOT_ZIP);
  }
  // The start is gone, so every offset is wrong.
  await assert.rejects(readZip(archive.subarray(20)), NOT_ZIP);
});

test("rejects offsets and sizes that point outside the file", async () => {
  const archive = buildZip([{ path: "a.txt", bytes: text("hello") }]);
  const view = new DataView(archive.buffer, archive.byteOffset);
  const central = view.getUint32(archive.length - 6, true);
  for (const field of [20, 28, 42]) {
    const broken = new Uint8Array(archive);
    const at = new DataView(broken.buffer);
    if (field === 28) at.setUint16(central + field, 0xfff0, true);
    else at.setUint32(central + field, 0xfffffff0, true);
    await assert.rejects(readZip(broken), NOT_ZIP, `field ${field}`);
  }
});

test("rejects broken deflate data", async () => {
  const archive = buildZip([{ path: "a.txt", bytes: text("hello"), method: 8, packed: text("not deflate") }]);
  await assert.rejects(readZip(archive), NOT_ZIP);
});

test("rejects encrypted, zip64 and other methods", async () => {
  const entry = { path: "a.txt", bytes: text("hello") };
  await assert.rejects(readZip(buildZip([{ ...entry, flags: 1 }])), /encrypted/);
  await assert.rejects(readZip(buildZip([{ ...entry, method: 12 }])), /compression/);
  await assert.rejects(readZip(buildZip([{ ...entry, claimed: 0xffffffff }])), /zip64/);
});

test("caps the number of entries", async () => {
  const entries = Array.from({ length: MAX_ZIP_ENTRIES + 1 }, (_, i) => ({ path: `${i}`, bytes: new Uint8Array() }));
  await assert.rejects(readZip(buildZip(entries)), /more than 500 files/);
  assert.equal((await readZip(buildZip(entries.slice(1)))).length, MAX_ZIP_ENTRIES);
});

test("counts the bytes that come out, not the size the archive claims", async () => {
  const bytes = new Uint8Array(MAX_UNPACKED_BYTES / 2 + 1);
  const packed = deflateRawSync(bytes);
  const bomb = { path: "a", bytes, method: 8, packed, claimed: 10 };
  assert.equal((await readZip(buildZip([bomb])))[0].bytes.length, bytes.length);
  await assert.rejects(readZip(buildZip([bomb, { ...bomb, path: "b" }])), /more than 100 MB/);
});

test("reads a project from a deflated zip", async () => {
  const source = text("A scenario.\n".repeat(100));
  const map = text("QUJD\n");
  const project = await readProject(
    buildZip([
      { path: "draft-scenarios/clash/my_map.typ", bytes: source, deflate: true },
      { path: "assets/map-files/my_map.map", bytes: map, deflate: true },
    ]),
  );
  assert.equal(project.name, "my map");
  assert.equal(project.source, new TextDecoder().decode(source));
  assert.deepEqual(project.uploads, [{ path: "assets/map-files/my_map.map", bytes: map }]);
});
