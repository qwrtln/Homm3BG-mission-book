import assert from "node:assert/strict";
import { test } from "node:test";
import { inflateSync } from "node:zlib";

import { encodePng, fadedCache, fadedPictures } from "../../shared/faded.ts";

test("finds backdrops, with the book's default strength, and faded pictures", () => {
  const text = [
    '#backdrop("art/a.png", x: 1cm)',
    '#backdrop("art/b.png", x: per-language(1cm, pl: 2cm), opacity: 10%, mirrored: true)',
    '  #align(center, picture("art/c.png", width: per-language(55%, de: 45%), opacity: 20%))',
  ].join("\n");
  assert.deepEqual(fadedPictures(text), [
    { path: "art/a.png", opacity: 7 },
    { path: "art/b.png", opacity: 10 },
    { path: "art/c.png", opacity: 20 },
  ]);
});

test("leaves to the book what it cannot make ahead", () => {
  const text = [
    '#picture("art/a.png", width: 50%)',
    '#picture("maps/a.png", opacity: 20%)',
    '#picture("art/a.jpg", opacity: 20%)',
    '#backdrop("art/a.png", opacity: 7.5%)',
    '#backdrop("art/a.png", opacity: per-language(7%, pl: 9%))',
  ].join("\n");
  assert.deepEqual(fadedPictures(text), []);
});

test("monolith arrows bring their half-strength shadow", () => {
  assert.deepEqual(fadedPictures("#monolith-arrow(1%, 2%, 3deg)"), [
    { path: "images/movement_token_shadow.png", opacity: 50 },
  ]);
});

test("the PNG holds the pixels as given, faint ones included", async () => {
  const pixels = new Uint8ClampedArray([200, 100, 50, 1, 10, 20, 30, 0, 1, 2, 3, 255, 4, 5, 6, 7]);
  const png = Buffer.from(await encodePng(2, 2, pixels));
  assert.equal(png.readUInt32BE(16), 2);
  assert.equal(png.readUInt32BE(20), 2);
  const data = png.indexOf("IDAT");
  const rows = inflateSync(png.subarray(data + 4, data + 4 + png.readUInt32BE(data - 4)));
  assert.deepEqual([...rows], [0, ...pixels.slice(0, 8), 0, ...pixels.slice(8)]);
});

test("a faded copy is made again only when the picture's bytes change", async () => {
  let made = 0;
  const faded = fadedCache(async (source) => {
    made++;
    return source.slice();
  });
  const first = await faded("20/art/a.png", Uint8Array.of(1), 20);
  assert.equal(await faded("20/art/a.png", Uint8Array.of(1), 20), first);
  assert.deepEqual(await faded("20/art/a.png", Uint8Array.of(2), 20), Uint8Array.of(2));
  assert.equal(await faded("20/art/b.png", null, 20), null);
  assert.equal(made, 2);
});
