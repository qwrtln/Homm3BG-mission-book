// Tier 1. What a double-click on the PDF lands on: the header picture, a map,
// and the card of a map in the dialog.

import assert from "node:assert/strict";
import { test } from "node:test";

import { cardForMap, headerLines, mapAt, onHeaderPicture } from "../../shared/pdf-targets.ts";

const box = (name: string, page: number, left: number, top: number) => ({
  name,
  page,
  left,
  top,
  width: 100,
  height: 50,
  captions: [],
});

test("a point finds the map it is on, on its own page only", () => {
  const maps = [box("a.png", 1, 10, 10), box("b.png", 2, 10, 10)];
  assert.equal(mapAt(maps, 1, { x: 10, y: 10 }), 0);
  assert.equal(mapAt(maps, 2, { x: 110, y: 60 }), 1);
  assert.equal(mapAt(maps, 1, { x: 111, y: 30 }), null);
  assert.equal(mapAt(maps, 3, { x: 20, y: 20 }), null);
});

test("of two overlapping maps the later one, drawn on top, is found", () => {
  assert.equal(mapAt([box("a.png", 1, 0, 0), box("b.png", 1, 50, 20)], 1, { x: 60, y: 30 }), 1);
});

test("a map's card is the upload staged at its name, the last one when two collide", () => {
  const cards = [
    { id: 1, path: "assets/maps/a.png" },
    { id: 2, path: "assets/maps/b.png" },
    { id: 3, path: "assets/maps/a.png" },
    { id: 4, path: null },
  ];
  assert.equal(cardForMap(cards, "a.png"), 3);
  assert.equal(cardForMap(cards, "b.png"), 2);
  assert.equal(cardForMap(cards, "chain_link.png"), null);
});

test("the header picture is found at its place in the banner, and nowhere else on it", () => {
  assert.ok(onHeaderPicture({ x: 112, y: 95 }, 1));
  assert.ok(!onHeaderPicture({ x: 70, y: 95 }, 1), "left of it");
  assert.ok(!onHeaderPicture({ x: 250, y: 95 }, 1), "the title");
  assert.ok(!onHeaderPicture({ x: 112, y: 45 }, 1), "above it");
  assert.ok(!onHeaderPicture({ x: 112, y: 145 }, 1), "below it");
});

test("a taller banner has its picture lower", () => {
  assert.ok(onHeaderPicture({ x: 112, y: 145 }, 2));
  assert.ok(!onHeaderPicture({ x: 112, y: 65 }, 2));
});

test("the banner's lines are read from the #scenario call, and there is no picture without an image", () => {
  const call = (args: string) => `#import "/lib/book.typ": *\n\n#scenario(\n  title: [A],\n${args}) <a>\n`;
  assert.equal(headerLines(call('  image: "images/a.png",\n')), 1);
  assert.equal(headerLines(call('  image: "images/a.png",\n  lines: 2,\n')), 2);
  assert.equal(headerLines(call("  lines: 2,\n")), null);
  assert.equal(headerLines(call('  image: "images/a.png",\n  // lines: 2,\n')), 1);
  assert.equal(headerLines("Just text.\n"), null);
});
