import assert from "node:assert/strict";
import test from "node:test";

import {
  atColumnEdges,
  boxAt,
  captionNear,
  edgeSpeed,
  landed,
  nearestSpan,
  othersText,
  overText,
  resizedBox,
  resizedToColumn,
  snapped,
  tagText,
  within,
} from "../../shared/map-box.ts";
import type { TextRun } from "../../shared/page-match.ts";

const run = (x: number, y: number, width = 100): TextRun => ({ str: "word", x, y, width, height: 10 });
const footer = run(290, 800, 10);
const at = (x: number, y: number, width = 200, height = 100) => ({
  left: x - width / 2,
  top: y - height / 2,
  width,
  height,
});

test("snaps into the free space below a column's text", () => {
  const runs = [run(42.52, 700), run(312, 300), footer];
  const result = snapped(at(400, 500), runs);
  assert.ok(result);
  assert.equal(result.width, 200);
  assert.ok(Math.abs(result.left + result.width / 2 - 432.285) < 0.01);
  assert.ok(Math.abs(result.top + result.height / 2 - (314.5 + 734.39) / 2) < 0.01);
});

test("snapping shrinks, keeps proportions and never grows", () => {
  const result = snapped(at(400, 700, 500, 500), [run(312, 500)]);
  assert.ok(result);
  assert.equal(result.width, result.height);
  assert.ok(Math.abs(result.height - (734.39 - 514.5)) < 0.01);
});

test("does not snap without text, over the gutter, above the text or in little room", () => {
  assert.equal(snapped(at(400, 500), [footer]), null);
  assert.equal(snapped(at(297, 500), [run(312, 300)]), null);
  assert.equal(snapped(at(400, 200), [run(312, 300)]), null);
  assert.equal(snapped(at(400, 700), [run(312, 650)]), null);
});

test("overText needs more than a point of overlap", () => {
  const runs = [run(100, 200)];
  assert.equal(overText({ left: 0, top: 0, width: 101, height: 500 }, runs), false);
  assert.equal(overText({ left: 0, top: 0, width: 102, height: 500 }, runs), true);
  assert.equal(overText({ left: 0, top: 202, width: 500, height: 50 }, runs), false);
  assert.equal(overText({ left: 0, top: 0, width: 600, height: 842 }, [footer]), false);
});

test("leaves out a map's own labels and captions, wherever they are", () => {
  const far = { own: true, left: 400, top: 590, width: 100, height: 12 };
  const map = { name: "a.png", page: 1, left: 100, top: 100, width: 200, height: 200, captions: [far] };
  const label = run(150, 200, 50);
  const caption = run(150, 325, 100);
  const body = run(150, 400);
  const beside = run(320, 200);
  assert.deepEqual(othersText([label, caption, body, beside, run(400, 600)], map), [body, beside]);
});

const PAGE = { width: 595.28, height: 841.89 };

test("a column with another map in it is free only below that map", () => {
  const runs = [run(312, 100)];
  const other = { left: 330, top: 200, width: 200, height: 200 };
  assert.equal(snapped(at(430, 300), runs, [other]), null);
  const result = snapped(at(430, 550), runs, [other]);
  assert.ok(result && result.top > 400);
  // One in the other column takes nothing.
  assert.deepEqual(snapped(at(430, 300), runs, [{ ...other, left: 50 }]), snapped(at(430, 300), runs));
});

test("a map near a column's edge goes flush with it, and one further away stays", () => {
  const box = (left: number, top: number) => ({ left, top, width: 200, height: 100 });
  assert.deepEqual(atColumnEdges(box(49, 300)), box(42.52, 300));
  assert.equal(atColumnEdges(box(90, 300)).left + 200, 283.47);
  assert.deepEqual(atColumnEdges(box(305, 75)), box(311.81, 68.88));
  assert.equal(atColumnEdges(box(200, 655)).top + 100, 760.39);
  assert.deepEqual(atColumnEdges(box(60, 300)), box(60, 300));
});

test("a resized corner stops at the side or the end of a column, in proportion", () => {
  const wide = resizedToColumn({ left: 311.81, top: 300, width: 235, height: 117.5 }, "se", PAGE);
  assert.ok(Math.abs(wide.left + wide.width - 552.76) < 0.01);
  assert.ok(Math.abs(wide.height * 2 - wide.width) < 0.01);
  const low = resizedToColumn({ left: 330, top: 600, width: 150, height: 157 }, "se", PAGE);
  assert.ok(Math.abs(low.top + low.height - 760.39) < 0.01);
  const high = resizedToColumn({ left: 100, top: 72, width: 100, height: 100 }, "nw", PAGE);
  assert.ok(Math.abs(high.top - 68.88) < 0.01);
  assert.ok(Math.abs(high.left + high.width - 200) < 0.01);
  const free = { left: 330, top: 300, width: 100, height: 100 };
  assert.equal(resizedToColumn(free, "se", PAGE), free);
});

test("resizing keeps the other corner, the proportions and the page", () => {
  const box = { left: 100, top: 100, width: 200, height: 100 };
  assert.deepEqual(resizedBox(box, "se", 500, 300, PAGE), { left: 100, top: 100, width: 400, height: 200 });
  assert.deepEqual(resizedBox(box, "nw", 200, 150, PAGE), { left: 200, top: 150, width: 100, height: 50 });
  const largest = resizedBox(box, "se", 5000, 5000, PAGE);
  assert.ok(largest.left + largest.width <= PAGE.width + 0.01);
  assert.equal(resizedBox(box, "se", 0, 0, PAGE).width, 57);
});

test("a caption goes under the middle of its map when near it", () => {
  const map = { left: 100, top: 100, width: 200, height: 100 };
  const caption = { left: 153, top: 210, width: 100, height: 10 };
  assert.deepEqual(captionNear(caption, map), { ...caption, left: 150, top: 207.17 });
  assert.deepEqual(captionNear({ ...caption, left: 170, top: 230 }, map), { ...caption, left: 170, top: 230 });
});

test("a box stays on its page", () => {
  assert.deepEqual(boxAt(0, 900, 100, 50, PAGE), { left: 0, top: PAGE.height - 50, width: 100, height: 50 });
});

test("the edges of the pane scroll it, faster nearer the edge", () => {
  assert.equal(edgeSpeed(500, 0, 1000), 0);
  assert.ok(edgeSpeed(40, 0, 1000) < 0);
  assert.ok(edgeSpeed(5, 0, 1000) < edgeSpeed(40, 0, 1000));
  assert.ok(edgeSpeed(995, 0, 1000) > 0);
});

test("a point between two pages belongs to the nearer one", () => {
  const spans = [
    { top: 0, bottom: 100 },
    { top: 120, bottom: 220 },
  ];
  assert.equal(nearestSpan(105, spans), 0);
  assert.equal(nearestSpan(115, spans), 1);
  assert.equal(nearestSpan(50, []), -1);
});

test("the tag names the page only when it is another one", () => {
  const map = { name: "a.png", page: 2, left: 0, top: 0, width: 72, height: 72, captions: [] };
  assert.equal(tagText(map, 2, 72), "2.54 cm");
  assert.equal(tagText(map, 3, 72), "2.54 cm, page 3");
});

test("a map landed when its middle is where it was dropped, whatever its size", () => {
  const map = { name: "a.png", page: 2, captions: [], ...at(300, 400) };
  assert.ok(landed([map], "a.png", 2, at(300.5, 400, 90, 45)));
  assert.ok(!landed([map], "a.png", 2, at(302, 400)));
  assert.ok(!landed([map], "a.png", 1, at(300, 400)));
  assert.ok(!landed([map], "b.png", 2, at(300, 400)));
});

test("a caption beside a map or across its edge is not within it", () => {
  const map = at(300, 400);
  assert.ok(within(at(300, 440, 60, 10), map));
  assert.ok(!within(at(390, 410, 60, 10), map), "over the right edge");
  assert.ok(!within(at(300, 450, 60, 10), map), "over the bottom edge");
  assert.ok(!within(at(300, 470, 60, 10), map), "below");
});
