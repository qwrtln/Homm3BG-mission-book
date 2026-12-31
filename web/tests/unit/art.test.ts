// Tier 1. The art a scenario takes from assets/art/: names, search, the two
// commands and the place each goes, and the grayscale test.

import assert from "node:assert/strict";
import test from "node:test";

import { artCommand, artName, artPlace, isGray, renameArt, searchArt } from "../../shared/art.ts";

const TEXT = artCommand("text", "bless.png");
const BEHIND = artCommand("backdrop", "bless.png");

/** The scenario with the command inserted for a cursor at "|". */
function inserted(marked: string, kind: "text" | "backdrop"): string {
  const cursor = marked.slice(0, marked.indexOf("|")).split("\n").length - 1;
  const source = marked.replace("|", "");
  const { text, line } = artPlace(source, cursor, artCommand(kind, "bless.png"), kind);
  assert.match(text.split("\n")[line - 1], /bless\.png/, "the reported line holds the command");
  return text;
}

const HEAD = `#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [T],
)`;

test("the two commands are the book's usual ones", () => {
  assert.equal(TEXT, '#align(center, picture("art/bless.png", width: 60%, opacity: 20%))');
  assert.equal(BEHIND, '#backdrop("art/bless.png", x: 10.5cm, y: 14.85cm, width: 21cm, opacity: 7%)');
});

test("an upload never takes a name the book or another upload has", () => {
  assert.equal(artName("My Dragon.PNG", []), "My_Dragon.png");
  assert.equal(artName("bless.png", ["bless.png"]), "bless_2.png");
  assert.equal(artName("Bless.png", ["bless.png", "bless_2.png"]), "Bless_3.png");
});

test("search takes every word, in any order", () => {
  const names = ["fire_magic.png", "fire_shield.png", "tome_of_fire_magic.png"];
  assert.deepEqual(searchArt(names, "magic fire"), ["fire_magic.png", "tome_of_fire_magic.png"]);
  assert.deepEqual(searchArt(names, ""), names);
});

test("in the text: on lines of its own after the cursor's line", () => {
  const source = `${HEAD}\n\n#columns(2)[\n  One.|\n\n  Two.\n]\n`;
  assert.equal(inserted(source, "text"), `${HEAD}\n\n#columns(2)[\n  One.\n\n  ${TEXT}\n\n  Two.\n]\n`);
});

test("in the text: a blank line takes it", () => {
  const source = `${HEAD}\n\n#columns(2)[\n  One.\n|\n  Two.\n]\n`;
  assert.equal(inserted(source, "text"), `${HEAD}\n\n#columns(2)[\n  One.\n\n  ${TEXT}\n\n  Two.\n]\n`);
});

test("in the text: it stays in the list item the cursor is on", () => {
  const source = `${HEAD}\n\n#columns(2)[\n  - one|\n  - two\n]\n`;
  assert.equal(inserted(source, "text"), `${HEAD}\n\n#columns(2)[\n  - one\n    ${TEXT}\n  - two\n]\n`);
});

test("in the text: never inside the header or another command", () => {
  const body = `\n\n#columns(2)[\n  One.\n]\n`;
  const atEnd = `${HEAD}\n\n#columns(2)[\n  One.\n\n  ${TEXT}\n]\n`;
  assert.equal(inserted(`|${HEAD}${body}`, "text"), atEnd);
  assert.equal(inserted(`${HEAD.replace("title: [T],", "title: [T],|")}${body}`, "text"), atEnd);
  const map = `${HEAD}\n\n#map("a.png")[\n  #caption-at(1%, 2%)[A]|\n]\n`;
  assert.equal(inserted(map, "text"), `${HEAD}\n\n#map("a.png")[\n  #caption-at(1%, 2%)[A]\n]\n\n${TEXT}\n`);
});

test("in the text: after the paragraph, so its italics stay whole", () => {
  const source = `${HEAD}\n\n#columns(2)[\n  _One.|\n  Two._\n\n  Three.\n]\n`;
  assert.equal(inserted(source, "text"), `${HEAD}\n\n#columns(2)[\n  _One.\n  Two._\n\n  ${TEXT}\n\n  Three.\n]\n`);
});

test("in the text: never inside a block comment", () => {
  const source = `${HEAD}\n\n/* a|\nb */\n`;
  assert.equal(inserted(source, "text"), `${HEAD}\n\n/* a\nb */\n\n${TEXT}\n`);
});

test("behind the page: before the block that holds the cursor", () => {
  const source = `${HEAD}\n\n#columns(2)[\n  - one|\n]\n`;
  assert.equal(inserted(source, "backdrop"), `${HEAD}\n\n${BEHIND}\n\n#columns(2)[\n  - one\n]\n`);
});

test("behind the page: after a top-level line, and never inside a top-level list", () => {
  const page = `${HEAD}\n\n#pagebreak()|\n\n#map("a.png")\n`;
  assert.equal(inserted(page, "backdrop"), `${HEAD}\n\n#pagebreak()\n\n${BEHIND}\n\n#map("a.png")\n`);
  const list = `${HEAD}\n\nRules:\n- one|\n- two\n`;
  assert.equal(inserted(list, "backdrop"), `${HEAD}\n\nRules:\n\n${BEHIND}\n\n- one\n- two\n`);
});

test("a rename follows into the source, and only for that picture", () => {
  const source = '#picture("art/a.png") #backdrop("art/a.png") #art("a.png") #picture("art/ab.png")';
  assert.equal(
    renameArt(source, "a.png", "b.png"),
    '#picture("art/b.png") #backdrop("art/b.png") #art("b.png") #picture("art/ab.png")',
  );
});

test("gray pixels pass, colored ones do not, clear ones do not count", () => {
  assert.equal(isGray(Uint8ClampedArray.of(10, 12, 11, 255, 200, 200, 200, 128)), true);
  assert.equal(isGray(Uint8ClampedArray.of(200, 20, 20, 255, 9, 9, 9, 255)), false);
  assert.equal(isGray(Uint8ClampedArray.of(200, 20, 20, 0, 9, 9, 9, 255)), true);
});
