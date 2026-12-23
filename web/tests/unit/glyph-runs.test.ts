import assert from "node:assert/strict";
import { test } from "node:test";
import { type ContentItem, glyphRuns, markedBoxes } from "../../shared/glyph-runs.ts";

const OPS = {
  save: 1,
  restore: 2,
  transform: 3,
  constructPath: 4,
  beginMarkedContent: 5,
  beginMarkedContentProps: 6,
  endMarkedContent: 7,
};
const boxesOf = (...commands: [keyof typeof OPS, unknown?][]) =>
  markedBoxes({ fnArray: commands.map(([name]) => OPS[name]), argsArray: commands.map(([, args]) => args) }, OPS);

const text = (str: string, x: number, y: number): ContentItem => ({
  str,
  transform: [10, 0, 0, 10, x, y],
  width: str.length * 5,
  height: 10,
});

test("a vector glyph takes the frame it is clipped to, not the shapes drawn in it", () => {
  const boxes = boxesOf(
    ["save"],
    ["transform", [2, 0, 0, 2, 10, 20]],
    ["beginMarkedContentProps", ["Span", 4]],
    ["save"],
    ["constructPath", [28, [], [5, 10, 12, 15]]],
    ["transform", [0.01, 0, 0, -0.01, 5, 15]],
    ["constructPath", [22, [], [100, 100, 200, 200]]],
    ["restore"],
    ["endMarkedContent"],
    ["restore"],
  );
  assert.deepEqual([...boxes], [[4, [20, 40, 34, 50]]]);
});

test("a bitmap glyph fills the square of its transform, also when pdf.js skips the picture", () => {
  const boxes = boxesOf(
    ["beginMarkedContentProps", ["Span", 81]],
    ["save"],
    ["transform", [15, 0, 0, 15, 226, 143]],
    ["restore"],
    ["endMarkedContent"],
  );
  assert.deepEqual([...boxes], [[81, [226, 143, 241, 158]]]);
});

test("a transform ends with its restore, and drawing outside marked content has no box", () => {
  const boxes = boxesOf(
    ["save"],
    ["transform", [1, 0, 0, 1, 500, 500]],
    ["restore"],
    ["beginMarkedContent", ["Artifact"]],
    ["constructPath", [28, [], [0, 0, 9, 9]]],
    ["endMarkedContent"],
    ["beginMarkedContentProps", ["Span", 1]],
    ["constructPath", [28, [], [1, 2, 3, 4]]],
    ["endMarkedContent"],
  );
  assert.deepEqual([...boxes], [[1, [1, 2, 3, 4]]]);
});

test("a glyph's run stands where it is drawn, in the text's reading order", () => {
  const items: ContentItem[] = [
    text("Alpha", 70, 100),
    { type: "beginMarkedContentProps", id: "p5R_mc2" },
    { type: "endMarkedContent" },
    text("Beta", 70, 60),
  ];
  const glyphs = new Map([["p5R_mc2", "gold"]]);
  // Alone in the last cell of a table: nothing in the text says where.
  const runs = glyphRuns(items, glyphs, new Map([[2, [200, 78.5, 215, 88.5]]]), (x, y) => [x, 420 - y]);
  assert.deepEqual(
    runs.map((run) => run.str),
    ["Alpha", "gold", "Beta"],
  );
  // On the baseline of text at y 80, the frame's top at its top.
  assert.deepEqual(runs[1], { str: "gold", x: 200, y: 340, width: 15, height: 8.5, glyph: true });
});
