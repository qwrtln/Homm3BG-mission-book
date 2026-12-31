// Says whether an uploaded image will print well, from the file's own header
// bytes. It only advises: no upload is refused for what is found here.

export type ImageKind = "header" | "map" | "art";

export interface ImageSize {
  width: number;
  height: number;
}

export type ImageCheck =
  | { verdict: "ok"; size: ImageSize }
  | { verdict: "unreadable" }
  | { verdict: "small"; size: ImageSize; minWidth: number }
  | { verdict: "large"; size: ImageSize; bytes: number; maxWidth: number };

// The header is drawn 2.43 cm wide (68.9pt in banner() of lib/book.typ): under
// 144 px that is below 150 dpi, and 1200 px is already far more than it shows.
export const HEADER_MIN_WIDTH = 144;
export const HEADER_MAX_WIDTH = 1200;
// The templates draw a map 12.6 cm wide: under 744 px that is below 150 dpi.
// 2480 px is 300 dpi across a whole A4 page, more than any map needs.
export const MAP_MIN_WIDTH = 744;
export const MAP_MAX_WIDTH = 2480;

// In the text, art is inserted at 60% of a column, about 5.4 cm: under 320 px
// that is below 150 dpi. Behind the page it is too faint for that to matter.
export const ART_MIN_WIDTH = 320;
export const ART_MAX_WIDTH = 2480;

const LIMITS: Record<ImageKind, { min: number; max: number }> = {
  header: { min: HEADER_MIN_WIDTH, max: HEADER_MAX_WIDTH },
  map: { min: MAP_MIN_WIDTH, max: MAP_MAX_WIDTH },
  art: { min: ART_MIN_WIDTH, max: ART_MAX_WIDTH },
};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const EXIF_ID = [0x45, 0x78, 0x69, 0x66, 0, 0]; // "Exif\0\0"
const ORIENTATION_TAG = 0x112;

const startsWith = (bytes: Uint8Array, prefix: number[], at = 0): boolean =>
  prefix.every((byte, i) => bytes[at + i] === byte);

/** The signature, then the IHDR chunk, which the format puts first. */
function pngSize(bytes: Uint8Array, view: DataView): ImageSize | null {
  if (bytes.length < 24 || view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) return null;
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

/** The orientation an APP1 Exif block gives, or 1 when it gives none. */
function exifOrientation(block: Uint8Array): number {
  if (!startsWith(block, EXIF_ID) || block.length < 14) return 1;
  const view = new DataView(block.buffer, block.byteOffset + 6, block.length - 6);
  const little = view.getUint16(0) === 0x4949;
  const directory = view.getUint32(4, little);
  if (directory + 2 > view.byteLength) return 1;
  const entries = view.getUint16(directory, little);
  for (let i = 0; i < entries; i++) {
    const at = directory + 2 + i * 12;
    if (at + 12 > view.byteLength) break;
    if (view.getUint16(at, little) === ORIENTATION_TAG) return view.getUint16(at + 8, little);
  }
  return 1;
}

/** Walks the segments up to the frame header (SOF), which holds the size. */
function jpegSize(bytes: Uint8Array, view: DataView): ImageSize | null {
  let turned = false;
  let at = 2;
  while (at + 1 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1; // a fill byte
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2; // no length follows
      continue;
    }
    // The end of the file, or the picture data, with no frame header seen.
    if (marker === 0xd9 || marker === 0xda || at + 4 > bytes.length) return null;
    const length = view.getUint16(at + 2);
    const end = at + 2 + length;
    if (length < 2 || end > bytes.length) return null;
    // C4, C8 and CC share the range and are tables, not frames.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (length < 7) return null;
      const height = view.getUint16(at + 5);
      const width = view.getUint16(at + 7);
      return turned ? { width: height, height: width } : { width, height };
    }
    // Orientations 5 to 8 lay the picture on its side. The browser shows it so.
    if (marker === 0xe1 && exifOrientation(bytes.subarray(at + 4, end)) >= 5) turned = true;
    at = end;
  }
  return null;
}

/**
 * The size a PNG or JPEG is shown at, or null for anything else, a truncated
 * header or a zero dimension.
 */
export function imageSize(bytes: Uint8Array): ImageSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const size = startsWith(bytes, PNG_SIGNATURE)
    ? pngSize(bytes, view)
    : startsWith(bytes, [0xff, 0xd8])
      ? jpegSize(bytes, view)
      : null;
  return size && size.width > 0 && size.height > 0 ? size : null;
}

/** Whether an image is fine for its place in the book, by its width. */
export function checkImage(kind: ImageKind, bytes: Uint8Array): ImageCheck {
  const size = imageSize(bytes);
  if (!size) return { verdict: "unreadable" };
  const { min, max } = LIMITS[kind];
  if (size.width < min) return { verdict: "small", size, minWidth: min };
  if (size.width > max) return { verdict: "large", size, bytes: bytes.length, maxWidth: max };
  return { verdict: "ok", size };
}

/** The size at no more than `maxWidth`, in the same proportions; never larger. */
export function shrunkSize({ width, height }: ImageSize, maxWidth: number): ImageSize {
  if (width <= maxWidth) return { width, height };
  return { width: Math.max(1, maxWidth), height: Math.max(1, Math.round((height * maxWidth) / width)) };
}
