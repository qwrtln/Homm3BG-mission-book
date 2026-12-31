import assert from "node:assert/strict";
import { test } from "node:test";

import { checkImage, imageSize, shrunkSize } from "../../shared/image-check.ts";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const u16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];
const u32 = (n: number) => [...u16(n >>> 16), ...u16(n)];
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

/** A PNG's signature and IHDR chunk, which is all the size is read from. */
function png(width: number, height: number): Uint8Array {
  return Uint8Array.from([
    ...PNG_SIGNATURE,
    ...u32(13),
    ...ascii("IHDR"),
    ...u32(width),
    ...u32(height),
    8,
    6,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  ]);
}

const segment = (marker: number, data: number[]) => [0xff, marker, ...u16(data.length + 2), ...data];
const frame = (width: number, height: number, marker = 0xc0) =>
  segment(marker, [8, ...u16(height), ...u16(width), 1, 1, 0x11, 0]);

function jpeg(...segments: number[][]): Uint8Array {
  return Uint8Array.from([0xff, 0xd8, ...segments.flat()]);
}

/** An APP1 Exif block holding one tag, the orientation. */
function exif(orientation: number, little: boolean): number[] {
  const two = (n: number) => (little ? u16(n).reverse() : u16(n));
  const four = (n: number) => (little ? u32(n).reverse() : u32(n));
  const tiff = [...ascii(little ? "II" : "MM"), ...two(42), ...four(8), ...two(1)];
  return segment(0xe1, [
    ...ascii("Exif"),
    0,
    0,
    ...tiff,
    ...two(0x112),
    ...two(3),
    ...four(1),
    ...two(orientation),
    0,
    0,
  ]);
}

test("reads a PNG's size from IHDR", () => {
  assert.deepEqual(imageSize(png(426, 422)), { width: 426, height: 422 });
  assert.deepEqual(imageSize(png(70000, 1)), { width: 70000, height: 1 });
});

test("reads a JPEG's size from its frame header, past APP and table segments", () => {
  const app0 = segment(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  const tables = [segment(0xdb, [0, 1, 2]), segment(0xc4, [9, 9, 9, 9, 9, 9, 9]), segment(0xcc, [9, 9, 9, 9, 9])];
  const jpg = segment(0xc8, [9, 9, 9, 9, 9]);
  for (const marker of [0xc0, 0xc2, 0xcf]) {
    assert.deepEqual(imageSize(jpeg(app0, ...tables, jpg, frame(800, 600, marker))), { width: 800, height: 600 });
  }
  // Fill bytes may stand before a marker.
  assert.deepEqual(imageSize(jpeg([0xff, 0xff], frame(3, 4))), { width: 3, height: 4 });
});

test("a JPEG turned by its EXIF orientation is measured as it is shown", () => {
  for (const little of [true, false]) {
    for (const orientation of [5, 6, 7, 8]) {
      assert.deepEqual(imageSize(jpeg(exif(orientation, little), frame(800, 600))), { width: 600, height: 800 });
    }
    for (const orientation of [1, 2, 3, 4]) {
      assert.deepEqual(imageSize(jpeg(exif(orientation, little), frame(800, 600))), { width: 800, height: 600 });
    }
  }
});

test("junk, truncated files and zero dimensions have no size", () => {
  const cases: Uint8Array[] = [
    new Uint8Array(),
    Uint8Array.from(ascii("not really an image, and never decoded")),
    Uint8Array.from(PNG_SIGNATURE),
    png(10, 10).slice(0, 23),
    png(0, 10),
    png(10, 0),
    jpeg(),
    jpeg(frame(0, 10)),
    jpeg(frame(10, 0)),
    jpeg(frame(10, 10)).slice(0, 8),
    // A length too short to move forward, and one that runs past the end.
    jpeg([0xff, 0xe0, 0, 0], frame(10, 10)),
    jpeg([0xff, 0xe0, 0xff, 0xff]),
    // The picture data starts and no frame header has come.
    jpeg(segment(0xda, [0, 0]), frame(10, 10)),
    Uint8Array.from([0xff, 0xd8, ...new Array(5000).fill(0xff)]),
    // An Exif block cut short must not read past itself.
    jpeg(segment(0xe1, [...ascii("Exif"), 0, 0, ...ascii("II"), 42, 0, 255, 255, 255, 255])),
  ];
  for (const bytes of cases) assert.equal(imageSize(bytes), null, `${[...bytes.slice(0, 16)]}`);
});

test("never throws on random bytes", () => {
  let seed = 1;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed % 256;
  };
  for (let i = 0; i < 2000; i++) {
    const body = Array.from({ length: i % 90 }, () => (random() < 80 ? 0xff : random()));
    imageSize(Uint8Array.from([0xff, 0xd8, ...body]));
    imageSize(Uint8Array.from([...PNG_SIGNATURE, ...body]));
  }
});

test("a header is small under 144 px and large over 1200 px", () => {
  const verdict = (width: number) => checkImage("header", png(width, 100)).verdict;
  assert.deepEqual([143, 144, 1200, 1201].map(verdict), ["small", "ok", "ok", "large"]);
});

test("a map is small under 744 px and large over 2480 px", () => {
  const verdict = (width: number) => checkImage("map", png(width, 100)).verdict;
  assert.deepEqual([743, 744, 2480, 2481].map(verdict), ["small", "ok", "ok", "large"]);
});

test("the check carries what its message needs", () => {
  const large = png(4128, 3604);
  assert.deepEqual(checkImage("map", large), {
    verdict: "large",
    size: { width: 4128, height: 3604 },
    bytes: large.length,
    maxWidth: 2480,
  });
  assert.deepEqual(checkImage("map", png(426, 422)), {
    verdict: "small",
    size: { width: 426, height: 422 },
    minWidth: 744,
  });
  assert.deepEqual(checkImage("header", new Uint8Array(3)), { verdict: "unreadable" });
});

test("shrinking keeps the proportions, never enlarges and leaves at least 1 px", () => {
  assert.deepEqual(shrunkSize({ width: 4128, height: 3604 }, 2480), { width: 2480, height: 2165 });
  assert.deepEqual(shrunkSize({ width: 100, height: 50 }, 1200), { width: 100, height: 50 });
  assert.deepEqual(shrunkSize({ width: 100000, height: 1 }, 1200), { width: 1200, height: 1 });
});

test("art is small under 320 px and large over 2480 px", () => {
  const verdict = (width: number) => checkImage("art", png(width, 100)).verdict;
  assert.deepEqual([verdict(319), verdict(320), verdict(2480), verdict(2481)], ["small", "ok", "ok", "large"]);
});
