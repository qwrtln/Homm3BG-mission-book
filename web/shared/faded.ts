// The faded pictures a scenario asks for, made ahead of the compiler. Typst has
// no opacity for pictures, and the book's SVG stand-in is encoded anew on every
// build. Free of the DOM, so Node can test it.

/** One faded picture: its path under assets/ and its opacity in percent. */
export interface Faded {
  path: string;
  opacity: number;
}

/**
 * The pictures `text` asks the book to fade: with backdrop(), whose default is
 * 7%, or with picture() and an opacity. Only PNGs under assets/ and whole
 * percents; the book fades the rest itself.
 */
export function fadedPictures(text: string): Faded[] {
  const found: Faded[] = [];
  for (const [, call, path, rest] of text.matchAll(/\b(backdrop|picture)\("(?!\/|maps\/)([^"]+\.png)"(.*)$/gm)) {
    const given = /\bopacity:\s*([^,)]+)/.exec(rest)?.[1].trim();
    const percent = given === undefined ? (call === "backdrop" ? "7%" : "100%") : given;
    const opacity = Number(/^(\d+)%$/.exec(percent)?.[1] ?? 100);
    if (opacity < 100) found.push({ path, opacity });
  }
  // The book draws this shadow at half strength under every monolith arrow.
  if (text.includes("monolith-arrow(")) found.push({ path: "images/movement_token_shadow.png", opacity: 50 });
  return found;
}

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

/**
 * Keeps each faded copy and makes it again only when its picture's bytes
 * change, as an upload's can. Gives null when there is no picture or no copy.
 */
export function fadedCache(
  make: (source: Uint8Array, opacity: number) => Promise<Uint8Array | null>,
): (key: string, source: Uint8Array | null, opacity: number) => Promise<Uint8Array | null> {
  const made = new Map<string, { source: Uint8Array; copy: Uint8Array | null }>();
  return async (key, source, opacity) => {
    if (!source) return null;
    const kept = made.get(key);
    if (kept && sameBytes(kept.source, source)) return kept.copy;
    const copy = await make(source, opacity).catch(() => null); // the book's own fading then holds
    made.set(key, { source, copy });
    return copy;
  };
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) crc = CRC[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(data.length + 8, (crc ^ 0xffffffff) >>> 0);
  return out;
}

/** RGBA pixels as a PNG. A canvas would do it, but rounds the colors of faint pixels. */
export async function encodePng(width: number, height: number, rgba: Uint8ClampedArray): Promise<Uint8Array> {
  const row = width * 4;
  const rows = new Uint8Array((row + 1) * height); // each row starts with filter 0
  for (let y = 0; y < height; y++) rows.set(rgba.subarray(y * row, (y + 1) * row), y * (row + 1) + 1);
  const deflated = new Blob([rows]).stream().pipeThrough(new CompressionStream("deflate"));
  const data = new Uint8Array(await new Response(deflated).arrayBuffer());
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 6], 8); // 8 bits, RGBA
  const parts = [
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    chunk("IHDR", header),
    chunk("IDAT", data),
    chunk("IEND", new Uint8Array()),
  ];
  return new Uint8Array(await new Blob(parts as Uint8Array<ArrayBuffer>[]).arrayBuffer());
}
