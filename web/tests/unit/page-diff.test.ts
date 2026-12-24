// Tier 1 check of the change marks: which words of a new build are marked.

import assert from "node:assert/strict";
import test from "node:test";
import { changedRects } from "../../shared/page-diff.ts";
import type { TextRun } from "../../shared/page-match.ts";

const run = (str: string, x: number, y: number): TextRun => ({ str, x, y, width: str.length * 6, height: 10 });
const page = (rounds: string) => [
  run("This Scenario is played over", 40, 100),
  run(rounds, 220, 100),
  run("Rounds.", 240, 100),
];

test("an unchanged page has no marks", () => {
  assert.equal(changedRects([page("13")], [page("13")]).marks.size, 0);
});

test("a changed word is marked, on its page, where it stands", () => {
  const { marks } = changedRects([page("13")], [page("14")]);
  assert.deepEqual([...marks.keys()], [1]);
  const [rect] = marks.get(1) ?? [];
  assert.equal(marks.get(1)?.length, 1);
  assert.ok(rect.left <= 220 && rect.left + rect.width >= 232, JSON.stringify(rect));
});

test("text that only moves is not marked", () => {
  const moved = page("13").map((r) => ({ ...r, y: r.y + 200 }));
  assert.equal(changedRects([page("13")], [[], moved]).marks.size, 0);
});

test("a changed glyph without a place names its page and has no box, and the words beside it keep theirs", () => {
  const glyph = (str: string): TextRun => ({ str, x: 0, y: 0, width: 0, height: 0, glyph: true, unplaced: true });
  const same = changedRects([[...page("13"), glyph("gold")]], [[...page("13"), glyph("gold")]]);
  assert.deepEqual([same.marks.size, same.unplaced.size], [0, 0]);
  const changed = changedRects([page("13"), [glyph("gold")]], [page("14"), [glyph("wood")]]);
  assert.deepEqual([...changed.marks.keys()], [1]);
  assert.deepEqual([...changed.unplaced], [2]);
});

test("a letter-spaced word is marked whole, though it shares letters with the old one", () => {
  // pdf.js reads the wide tracking of the line over the title as spaces.
  const kicker = (type: string) => [run(type, 40, 60), run(" ", 200, 60), run("S C E N A R I O", 210, 60)];
  const { marks } = changedRects([kicker("A L L I A N C E")], [kicker("C L A S H")]);
  assert.deepEqual(
    marks.get(1)?.map(({ left, width }) => ({ left, width })),
    [{ left: 40, width: "C L A S H".length * 6 }],
  );
});
