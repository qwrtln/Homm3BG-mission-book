// Tier 1 check of the welcome screen's name rule.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { parseBook } from "../../shared/build-plan.ts";
import { LANGUAGE_CODES, withScenarioLanguage } from "../../shared/languages.ts";
import {
  categoryOfPath,
  DRAFT_CATEGORIES,
  MAX_SCENARIO_NAME_LENGTH,
  MIN_SCENARIO_NAME_LENGTH,
  newScenarioDir,
  SCENARIO_KINDS,
  scenarioTitle,
  validateScenarioName,
  withCategory,
  withScenarioKind,
} from "../../shared/scenario-name.ts";
import { SCENARIO_TEXT } from "../../shared/scenario-text/index.ts";
import { readRepoFile, repoRoot } from "../helpers/repo.ts";

test("a title of letters, digits, spaces, hyphens and apostrophes is valid", () => {
  for (const name of ["The Queen's Gambit", "Bloody Grail 2", "Half-Way House", "Zażółć gęślą jaźń"]) {
    assert.deepEqual(validateScenarioName(name), { valid: true, message: "" }, name);
  }
});

test("surrounding spaces do not count towards the length", () => {
  assert.equal(validateScenarioName("  ab  ").valid, false);
  assert.equal(validateScenarioName(`  ${"a".repeat(MIN_SCENARIO_NAME_LENGTH)}  `).valid, true);
});

test("an empty name asks for one rather than complaining about its length", () => {
  const check = validateScenarioName("   ");
  assert.equal(check.valid, false);
  assert.match(check.message, /Name your scenario/);
});

test("a name past the field's own maxlength is rejected", () => {
  assert.equal(validateScenarioName("a".repeat(MAX_SCENARIO_NAME_LENGTH)).valid, true);
  assert.equal(validateScenarioName("a".repeat(MAX_SCENARIO_NAME_LENGTH + 1)).valid, false);
});

test("punctuation a file name or a branch would swallow is rejected", () => {
  // sanitizeFilename() and slugify() would fold all of these away, leaving a
  // name the contributor never typed.
  for (const name of ["bad/name", "name?", "name.tex", "name_two", "a@b", "#hash", "<tag>"]) {
    const check = validateScenarioName(name);
    assert.equal(check.valid, false, name);
    assert.match(check.message, /letters, digits, spaces/);
  }
});

test('the name "Updates" is reserved, whatever its case, because its branch would block every in-place edit branch', () => {
  for (const name of ["Updates", "updates", "  UPDATES "]) {
    assert.equal(validateScenarioName(name).valid, false, name);
  }
  assert.equal(validateScenarioName("Updates to the Valley").valid, true);
});

test("the draft categories are exactly the draft book's directories", () => {
  const dirs = parseBook(readRepoFile("draft-scenarios/drafts.typ")).map((entry) =>
    entry.dir.replace(/^draft-scenarios\//, ""),
  );
  assert.deepEqual(new Set(DRAFT_CATEGORIES), new Set(dirs));
});

test("the welcome screen offers the draft categories, in order, under their labels", () => {
  // The category radios are a RadioGroup (components/welcome/PickerMain.tsx), fed
  // by mapping DRAFT_CATEGORIES and reading CATEGORY_LABELS, rather than typed out
  // by hand — so there is no literal markup left to regex for each category and
  // label. This checks that the mapping itself is still there, order and all.
  const tsx = readRepoFile("web/app/components/welcome/PickerMain.tsx");
  assert.match(
    tsx,
    /DRAFT_CATEGORIES\.map\(\(category\) => /,
    "the category radios are not driven by DRAFT_CATEGORIES, in order",
  );
  assert.match(tsx, /value: category\b/, "a radio's value is not the mapped category");
  assert.match(tsx, /CATEGORY_LABELS\[category\]/, "a radio's label is not read from CATEGORY_LABELS");
});

test("a published or draft scenario's path names its category", () => {
  assert.equal(categoryOfPath("clash/x.typ"), "clash");
  assert.equal(categoryOfPath("coops/wandering_pretzels.typ"), "coops");
  assert.equal(categoryOfPath("campaigns/inferno_devilish_plan.typ"), "campaigns");
  for (const category of DRAFT_CATEGORIES) {
    assert.equal(categoryOfPath(`draft-scenarios/${category}/x.typ`), category);
  }
});

test("a path outside every category has none", () => {
  for (const path of ["templates/scenario.typ", "sections/credits.typ", "draft-scenarios/x.typ", "structure.typ"]) {
    assert.equal(categoryOfPath(path), null, path);
  }
});

test("a new scenario always lands under draft-scenarios, in the category chosen", () => {
  for (const category of DRAFT_CATEGORIES) {
    assert.equal(newScenarioDir(category), `draft-scenarios/${category}`);
  }
  assert.throws(() => newScenarioDir("templates"), /Unknown scenario category/);
});

test("a draft moves between categories and back, keeping its file name", () => {
  const path = "draft-scenarios/clash/my_scenario.typ";
  const moved = withCategory(path, "campaigns");
  assert.equal(moved, "draft-scenarios/campaigns/my_scenario.typ");
  assert.equal(withCategory(moved, "clash"), path);
  assert.throws(() => withCategory("clash/my_scenario.typ", "coops"), /not a draft scenario path/);
  assert.throws(() => withCategory(path, "templates"), /Unknown scenario category/);
});

const header = (type: string, title: string) =>
  `#scenario(\n  type: [${type}],\n  title: [${title}],\n  image: "images/x.png",\n) <x>\n`;

test("a header's standard kind follows the category it is filed under", () => {
  const coop = header("Cooperative Scenario", "Emerald Island");
  assert.equal(withScenarioKind(coop, "clash"), header("Clash Scenario", "Emerald Island"));
  assert.equal(withScenarioKind(coop, "alliances"), header("Alliance Scenario", "Emerald Island"));
  assert.equal(withScenarioKind(coop, "coops"), coop);
  for (const category of Object.keys(SCENARIO_KINDS)) {
    assert.ok(DRAFT_CATEGORIES.includes(category), category);
  }
});

test("a hand-written kind, a campaign header and a move into campaigns keep the header as it is", () => {
  const custom = header("Clash/Alliance Scenario", "Gold Rush");
  assert.equal(withScenarioKind(custom, "coops"), custom);
  const campaign = header("Castle Campaign --- The Queen's Gambit", "1\\. Greek Gift");
  assert.equal(withScenarioKind(campaign, "clash"), campaign);
  const clash = header("Clash Scenario", "Chain Link");
  assert.equal(withScenarioKind(clash, "campaigns"), clash);
  assert.equal(withScenarioKind("no header here", "clash"), "no header here");
});

test("the kind is written in the language the source names, whichever language it was in", () => {
  for (const language of LANGUAGE_CODES) {
    const { kinds } = SCENARIO_TEXT[language];
    for (const other of LANGUAGE_CODES) {
      const source = withScenarioLanguage(header(SCENARIO_TEXT[other].kinds.coops, "Emerald Island"), language);
      const expected = withScenarioLanguage(header(kinds.clash, "Emerald Island"), language);
      assert.equal(withScenarioKind(source, "clash"), expected, `${other} kind, ${language} source`);
    }
  }
});

test("scenarioTitle reads the header's title, past comments and other arguments", () => {
  assert.equal(scenarioTitle(header("Alliance Scenario", "Wur")), "Wur");
  const commented = `// #scenario(title: [Gone])\n/* title: [Gone] */\n${header("K", "Kept")}`;
  assert.equal(scenarioTitle(commented), "Kept");
  assert.equal(scenarioTitle('#scenario(image: "a)title:", title: [Kept])'), "Kept");
});

test("scenarioTitle prints escapes, dashes, calls and line breaks as text", () => {
  assert.equal(scenarioTitle(header("K", "1\\. Greek Gift")), "1. Greek Gift");
  assert.equal(scenarioTitle(header("K", "Kampaň Hradu -- Dámský\n  Gambit")), "Kampaň Hradu – Dámský Gambit");
  assert.equal(scenarioTitle(header("K", "Fire & #text(dark-red)[Ice]")), "Fire & Ice");
  assert.equal(scenarioTitle(header("K", "A \\ B~C")), "A B C");
});

test("scenarioTitle is null with no header, an unfinished one or an empty title", () => {
  assert.equal(scenarioTitle("== Rules"), null);
  assert.equal(scenarioTitle("#scenario(title: [Unfinished"), null);
  assert.equal(scenarioTitle(header("K", " ")), null);
});

test("scenarioTitle reads a plain title from every scenario in the book", () => {
  for (const dir of ["clash", "coops", "campaigns"]) {
    for (const file of readdirSync(join(repoRoot, dir)).filter((name) => name.endsWith(".typ"))) {
      const title = scenarioTitle(readRepoFile(`${dir}/${file}`));
      assert.ok(title, `${dir}/${file} has no title`);
      assert.doesNotMatch(title, /[\\#$~[\]]/, `${dir}/${file}: ${title}`);
    }
  }
});
