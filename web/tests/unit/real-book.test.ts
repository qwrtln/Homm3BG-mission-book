// Tier 1 tests against the repository's own .typ files. They assert
// invariants, never specific scenario titles, so adding or renaming a
// scenario does not break them — but a parser regression does.

import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { BOOK_FILES, FONT_FILES, parseBook, planBuild, scenarioHeading } from "../../shared/build-plan.ts";
import { readRepoFile, repoRoot } from "../helpers/repo.ts";

const books = BOOK_FILES.map(({ path }) => ({ path, scenarios: parseBook(readRepoFile(path)) }));

for (const { path, scenarios } of books) {
  test(`${path} adds scenarios that exist on disk`, () => {
    assert.ok(scenarios.length > 0, "the book is not empty");
    for (const entry of scenarios) {
      assert.ok(existsSync(join(repoRoot, entry.path)), `${entry.path} is added but not on disk`);
    }
  });
}

test("every scenario gives the picker a plain heading", () => {
  for (const entry of books.flatMap((book) => book.scenarios)) {
    const heading = scenarioHeading(readRepoFile(entry.path));
    assert.ok(heading, `${entry.path} has no #scenario header the picker can read`);
    assert.ok(heading.title.length > 0, `${entry.path} has an empty title`);
    assert.ok(!/[\\#[\]]/.test(heading.title), `${entry.path}'s title still holds markup: ${heading.title}`);
  }
});

test("a build compiles the book the scenario belongs to", () => {
  for (const { path, scenarios } of books) {
    const plan = planBuild(scenarios[0].path);
    assert.equal(plan.main, path);
    assert.equal(`${plan.inputs.scenario}.typ`, scenarios[0].path);
  }
});

test("the compiler is given every font in assets/fonts", () => {
  const fonts = readdirSync(join(repoRoot, "assets/fonts")).filter((name) => /\.(otf|ttf)$/.test(name));
  assert.deepEqual([...FONT_FILES].sort(), fonts.sort());
});
