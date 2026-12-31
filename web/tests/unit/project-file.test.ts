import assert from "node:assert/strict";
import { test } from "node:test";
import { downloadZip } from "client-zip";
import { type ProjectFile, projectArchiveName, projectEntries, readProject } from "../../shared/project-file.ts";

const text = (value: string): Uint8Array => new TextEncoder().encode(value);

/** A signature and an IHDR chunk, which is all the size check reads. */
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 3, 0, 0, 0, 2, 0,
]);
/** A frame header only. */
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 7, 8, 0, 100, 0, 200]);

const SCENARIO = "draft-scenarios/clash/dragon_s_lair.typ";
const SOURCE = '#scenario(\n  title: "Dragon\'s Lair",\n)\n';

async function zipOf(files: ProjectFile[]): Promise<Uint8Array> {
  const inputs = files.map(({ path, bytes }) => ({ name: path, input: bytes }));
  return new Uint8Array(await downloadZip(inputs).arrayBuffer());
}

const scenario = (path = SCENARIO, source = SOURCE): ProjectFile => ({ path, bytes: text(source) });

const read = async (...files: ProjectFile[]) => readProject(await zipOf(files));

test("round trip through client-zip", async () => {
  const uploads = new Map([
    ["assets/maps/dragon_s_lair_2p.png", PNG],
    ["assets/images/dragon_s_lair.jpg", JPEG],
    ["assets/map-files/dragon_s_lair_2p.map", text("QUJD\n")],
  ]);
  const entries = projectEntries(SCENARIO, SOURCE, uploads);
  assert.deepEqual(
    entries.map(({ path }) => path),
    [SCENARIO, ...[...uploads.keys()].sort()],
  );
  const project = await readProject(await zipOf(entries));
  assert.deepEqual(project, {
    name: "Dragon's Lair",
    category: "clash",
    source: SOURCE,
    uploads: entries.slice(1),
  });
  assert.equal(projectArchiveName("dragon_s_lair"), "dragon_s_lair_project.zip");
});

test("reads a re-zipped folder", async () => {
  const project = await read(
    scenario("My folder/coops/dragon_s_lair.typ", `\uFEFF${SOURCE.replaceAll("\n", "\r\n")}`),
    { path: "My folder/assets/map-files/a.map", bytes: text(" QU\r\nJD ") },
    { path: "My folder/assets/images/.DS_Store", bytes: text("junk") },
    { path: "My folder/assets/images/old/x.png", bytes: text("junk") },
    { path: "My folder/notes.txt", bytes: text("junk") },
    { path: "assets/images/outside.png", bytes: text("junk") },
    { path: "__MACOSX/My folder/coops/dragon_s_lair.typ", bytes: text("junk") },
    { path: "My folder/coops/._dragon_s_lair.typ", bytes: text("junk") },
  );
  assert.equal(project.category, "coops");
  assert.equal(project.source, SOURCE);
  assert.deepEqual(project.uploads, [{ path: "assets/map-files/a.map", bytes: text("QUJD\n") }]);
});

test("names the draft after the file when the title does not fit it", async () => {
  assert.equal((await read(scenario("clash/old_name.typ"))).name, "old name");
  await assert.rejects(read(scenario("clash/ab.typ")), /"ab\.typ" cannot name a scenario\. Use at least 3/);
  await assert.rejects(read(scenario("clash/a.b.c.typ")), /letters, digits/);
});

test("needs exactly one scenario", async () => {
  await assert.rejects(read({ path: "assets/images/x.png", bytes: PNG }), /no scenario file/);
  await assert.rejects(read(scenario(), scenario("clash/other.typ")), /more than one scenario/);
});

test("refuses a bad upload and names it", async () => {
  const bad: [string, Uint8Array, RegExp][] = [
    ["assets/images/my picture.png", PNG, /file name/],
    ["assets/images/.hidden.png", PNG, /file name/],
    ["assets/images/x.gif", PNG, /must end in/],
    ["assets/images/x.png", text("not an image"), /readable PNG or JPEG/],
    ["assets/maps/x.png", JPEG, /readable PNG image/],
    ["assets/map-files/x.map", text(""), /map editor save/],
    ["assets/map-files/x.map", text("not base64!"), /map editor save/],
    ["assets/map-files/x.map", new Uint8Array([0xff, 0xfe]), /UTF-8/],
  ];
  for (const [path, bytes, message] of bad) {
    await assert.rejects(read(scenario(), { path, bytes }), (error: Error) => {
      assert.match(error.message, message);
      return error.message.includes(path);
    });
  }
});

test("refuses path traversal, a path twice and a source that is not UTF-8", async () => {
  await assert.rejects(read(scenario(), { path: "assets/images/../../x.png", bytes: PNG }), /outside the zip/);
  await assert.rejects(read(scenario(`../${SCENARIO}`)), /outside the zip/);
  const image = { path: "assets/images/x.png", bytes: PNG };
  await assert.rejects(read(scenario(), image, image), /twice/);
  await assert.rejects(read({ path: SCENARIO, bytes: new Uint8Array([0xc3, 0x28]) }), /UTF-8/);
});

test("refuses what is not a zip", async () => {
  await assert.rejects(readProject(text("hello")), /not a readable zip/);
});

test("takes art, and refuses a picture that would replace one of the book's", async () => {
  const art = { path: "assets/art/mine.jpg", bytes: JPEG };
  assert.deepEqual((await read(scenario(), art)).uploads, [art]);
  const archive = await zipOf([scenario(), { path: "assets/art/Bless.png", bytes: PNG }]);
  await assert.rejects(readProject(archive, ["bless.png"]), /assets\/art\/Bless\.png.*already has/);
});
