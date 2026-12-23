// Tier 1 check of the word match that finds the source line of a double-click
// on the PDF.

import assert from "node:assert/strict";
import test from "node:test";
import { matchLine, sourceLine, type TextRun, wordsAt } from "../../shared/page-match.ts";

const SOURCE = [
  '#import "/lib/book.typ": *', // 1
  "#scenario(title: [Titans' Stronghold])", // 2
  "", // 3
  "  _A long time ago, a mighty fortress was built.", // 4
  "  No one has ever entered and returned to tell the tale._", // 5
  "  // A mighty comment that the page never shows.", // 6
  "  *Starting Resources:* 13~:gold:, 2~:valuables:", // 7
  "  == Victory Conditions", // 8
].join("\n");

const words = (word: string, before: string[] = [], after: string[] = []) => ({
  word,
  before,
  after,
  above: [],
  below: [],
});

test("a word resolves to the line that holds it with its neighbours", () => {
  assert.equal(matchLine(SOURCE, words("mighty", ["ago,", "a"], ["fortress", "was"])), 4);
  assert.equal(matchLine(SOURCE, words("tale.", ["tell", "the"])), 5);
});

test("case, punctuation and a hyphenated end do not matter", () => {
  assert.equal(matchLine(SOURCE, words("STRONGHOLD", ["TITANS’"])), 2);
  assert.equal(matchLine(SOURCE, words("Condi-", ["Victory"])), 8);
});

test("a word the source does not hold finds no line", () => {
  assert.equal(matchLine(SOURCE, words("zebra")), null);
});

const run = (str: string, x: number, y: number): TextRun => ({ str, x, y, width: str.length * 6, height: 10 });
const runs = [run("Starting Resources:", 40, 100), run("13", 160, 100), run("gold", 176, 100)];

test("a point on a run gives the word under it and its neighbours", () => {
  const clicked = wordsAt(runs, { x: 41, y: 96 });
  assert.equal(clicked?.word, "Starting");
  assert.ok(clicked?.after.includes("Resources:"));
  assert.equal(wordsAt(runs, { x: 500, y: 500 }), null);
});

test("a click on a page resolves to a source line", () => {
  assert.equal(sourceLine(SOURCE, runs, { x: 41, y: 96 }), 7);
  assert.equal(sourceLine(SOURCE, runs, { x: 500, y: 500 }), null);
});

test("glyphs that touch each other or a number stay words of their own", () => {
  const source = ["Pay 2:gold: now", "[:silver::silver::azure:]", "[:silver::silver::golden:]"].join("\n");
  const at = (str: string, x: number, width: number, glyph?: boolean): TextRun => ({
    str,
    x,
    y: 100,
    width,
    height: 10,
    glyph,
  });
  const stars = [at("silver", 40, 12, true), at("silver", 52, 12, true), at("golden", 64, 12, true)];
  assert.equal(sourceLine(source, stars, { x: 70, y: 96 }), 3);
  assert.equal(sourceLine(source, stars, { x: 45, y: 96 }), 3);
  assert.equal(sourceLine(source, [at("Pay 2", 40, 25), at("gold", 65, 12, true)], { x: 70, y: 96 }), 1);
});
