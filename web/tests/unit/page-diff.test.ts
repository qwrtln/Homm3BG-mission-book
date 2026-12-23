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
  assert.equal(changedRects([page("13")], [page("13")]).size, 0);
});

test("a changed word is marked, on its page, where it stands", () => {
  const marks = changedRects([page("13")], [page("14")]);
  assert.deepEqual([...marks.keys()], [1]);
  const [rect] = marks.get(1)!;
  assert.equal(marks.get(1)!.length, 1);
  assert.ok(rect.left <= 220 && rect.left + rect.width >= 232, JSON.stringify(rect));
});

test("text that only moves is not marked", () => {
  const moved = page("13").map((r) => ({ ...r, y: r.y + 200 }));
  assert.equal(changedRects([page("13")], [[], moved]).size, 0);
});
