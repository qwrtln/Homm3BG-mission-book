// Reads a zip a contributor picked. The archive is untrusted input, and the
// central directory is what counts: a writer that streams leaves the sizes in
// the local headers at zero.

export interface ZipEntry {
  path: string;
  bytes: Uint8Array;
}

export const MAX_ZIP_ENTRIES = 500;
export const MAX_UNPACKED_BYTES = 100 * 1024 * 1024;

const LOCAL_SIGNATURE = 0x04034b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const END_SIGNATURE = 0x06054b50;
const LOCAL_LENGTH = 30;
const CENTRAL_LENGTH = 46;
const END_LENGTH = 22;
const MAX_COMMENT_LENGTH = 0xffff;

const STORED = 0;
const DEFLATED = 8;
/** WinZip's AES encryption. */
const AES = 99;
// Bit 0: encrypted. Bit 6: strong encryption.
const ENCRYPTED_FLAGS = 0x41;

const ZIP64 = "This zip is in the zip64 format, which cannot be opened here. Zip the files again as a normal zip.";

const unreadable = (): Error => new Error("This file is not a readable zip.");
const tooLarge = (): Error =>
  new Error(`This zip unpacks to more than ${MAX_UNPACKED_BYTES / 1024 / 1024} MB, which is too much.`);

/** Where the end record starts. Its comment must reach exactly the end of the file. */
function findEnd(view: DataView): number {
  const last = view.byteLength - END_LENGTH;
  for (let at = last; at >= 0 && at >= last - MAX_COMMENT_LENGTH; at--) {
    if (view.getUint32(at, true) === END_SIGNATURE && view.getUint16(at + 20, true) === last - at) return at;
  }
  throw unreadable();
}

/** Inflates raw deflate data, giving up as soon as it passes `room` bytes. */
async function inflate(data: Uint8Array, room: number): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    const stream = new Blob([new Uint8Array(data)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    const reader = stream.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > room) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
  } catch {
    throw unreadable();
  }
  if (length > room) throw tooLarge();
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  return bytes;
}

/**
 * The files of a zip, in the order of its central directory, without the
 * directory entries. Rejects with an Error whose message is for the contributor.
 */
export async function readZip(archive: Uint8Array): Promise<ZipEntry[]> {
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  const end = findEnd(view);
  const count = view.getUint16(end + 10, true);
  const size = view.getUint32(end + 12, true);
  const start = view.getUint32(end + 16, true);
  if (count === 0xffff || size === 0xffffffff || start === 0xffffffff) throw new Error(ZIP64);
  if (count > MAX_ZIP_ENTRIES) throw new Error(`This zip holds more than ${MAX_ZIP_ENTRIES} files.`);
  const directoryEnd = start + size;
  if (directoryEnd > end) throw unreadable();

  const names = new TextDecoder();
  const entries: ZipEntry[] = [];
  let room = MAX_UNPACKED_BYTES;
  let at = start;
  for (let i = 0; i < count; i++) {
    if (at + CENTRAL_LENGTH > directoryEnd || view.getUint32(at, true) !== CENTRAL_SIGNATURE) throw unreadable();
    const flags = view.getUint16(at + 8, true);
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const unpacked = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const nameStart = at + CENTRAL_LENGTH;
    at = nameStart + nameLength + extraLength + commentLength;
    if (at > directoryEnd) throw unreadable();
    const path = names.decode(archive.subarray(nameStart, nameStart + nameLength));
    if (path.endsWith("/")) continue;
    if (flags & ENCRYPTED_FLAGS || method === AES) {
      throw new Error("This zip is encrypted. Zip the files again without a password.");
    }
    if (packed === 0xffffffff || unpacked === 0xffffffff || local === 0xffffffff) throw new Error(ZIP64);
    if (method !== STORED && method !== DEFLATED) {
      throw new Error(`"${path}" uses a compression that cannot be opened here. Zip the files again as a normal zip.`);
    }

    // File data always lies before the central directory.
    if (local + LOCAL_LENGTH > start || view.getUint32(local, true) !== LOCAL_SIGNATURE) throw unreadable();
    const from = local + LOCAL_LENGTH + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    if (from + packed > start) throw unreadable();
    const data = archive.subarray(from, from + packed);
    if (method === STORED && data.length > room) throw tooLarge();
    const bytes = method === STORED ? new Uint8Array(data) : await inflate(data, room);
    room -= bytes.length;
    entries.push({ path, bytes });
  }
  return entries;
}
