import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkScenario } from "../../shared/scenario-check.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

/** The rules that fire on the source, with the text each one marks. */
function found(source: string): [string, string][] {
  return checkScenario(source).map((finding) => [finding.rule, source.slice(finding.from, finding.to)]);
}

const rules = (source: string): string[] => found(source).map(([rule]) => rule);

const timed = (length: string, ...headings: string[]): string =>
  `== Scenario Length\n\n${length}\n\n== Timed Events\n\n${headings.map((h) => `${h}\n- Event.\n`).join("\n")}`;

test("event-after-end marks a Round past the Scenario Length", () => {
  assert.deepEqual(found(timed("12 Rounds", "*14th Round:*")), [["event-after-end", "*14th Round:*"]]);
  assert.deepEqual(rules(timed("Played over 12 Rounds.", "*End of 13th Round:*")), ["event-after-end"]);
  assert.deepEqual(rules(timed("12 Rounds", "*4th, 8th and 13th Rounds (Easy):*")), ["event-after-end"]);
  assert.deepEqual(rules(timed("12 Rounds", "*Round 13:*")), ["event-after-end"]);
});

test("event-after-end takes the highest length it can read", () => {
  for (const [length, heading] of [
    ["12 Rounds", "*12th Round:*"],
    ["This Scenario plays out over 8-10 Rounds.", "*10th Round:*"],
    ["Up to 11 or 15 Rounds", "*15th Round:*"],
    ["16 Rounds (15 on Impossible difficulty).", "*16th Round:*"],
    ["8 Rounds, with up to 4 additional tie-breaking Rounds if needed.", "*12th Round:*"],
    ["#v(2pt)\n12~Rounds", "*12th Round:*"],
  ]) {
    assert.deepEqual(rules(timed(length, heading)), [], length);
  }
});

test("event-after-end says nothing about a length it does not understand", () => {
  for (const length of [
    "Twelve Rounds",
    "12 Rounds and one additional Round",
    "12 Rounds, with additional Rounds",
    "Play until a Hero dies, at least 3 Rounds",
    "12",
    "",
  ]) {
    assert.deepEqual(rules(timed(length, "*20th Round:*")), [], length);
  }
  assert.deepEqual(rules("== Timed Events\n\n*20th Round:*\n"), []);
});

test("duplicate-event marks a repeated heading", () => {
  assert.deepEqual(found(timed("12 Rounds", "*4th and 8th Rounds:*", "*8th and 4th Rounds:*")), [
    ["duplicate-event", "*8th and 4th Rounds:*"],
  ]);
  for (const headings of [
    ["*4th Round:*", "*End of 4th Round:*"],
    ["*4th Round:*", "*4th Round (2-player Scenario only):*"],
    ["*4th Round:*", "*4th Round:* on Easy"],
    ["*4th Round:*", "*For a 2-player Scenario:*", "*4th Round:*"],
    ["*4th Round:*", "=== Alliance", "*4th Round:*"],
    ["*4th and 8th Rounds:*", "*8th Round:*"],
  ]) {
    assert.deepEqual(rules(timed("12 Rounds", ...headings)), [], headings.join(" "));
  }
});

test("event-order marks a heading that goes back", () => {
  assert.deepEqual(found(timed("12 Rounds", "*8th Round:*", "*4th Round:*")), [["event-order", "*4th Round:*"]]);
  assert.deepEqual(rules(timed("12 Rounds", "*4th and 8th Rounds:*", "*5th and 9th Rounds:*")), []);
  assert.deepEqual(rules(timed("12 Rounds", "*8th Round:*", "*#box[5th and all the following Rounds:]*")), []);
  assert.deepEqual(rules(timed("12 Rounds", "*8th Round:*", "*4th Round (Easy):*", "*9th Round:*")), []);
});

const counted = (count: string, ...headings: string[]): string =>
  `*Player Count:* ${count}\n\n== Map Setup\n\n${headings.map((h) => `${h}\n- Tile\n`).join("\n")}`;

test("player-count-setup marks a count outside the Player Count", () => {
  assert.deepEqual(found(counted("2 or 3", "*For a 4-player Scenario:*")), [["player-count-setup", "4"]]);
  assert.deepEqual(found(counted("2--4", "*For a 3-6 player Scenario:*")), [["player-count-setup", "3-6"]]);
  assert.deepEqual(rules(counted("2", "*5th Round (3-player Scenario only):*")), ["player-count-setup"]);
});

test("player-count-setup marks a count that no setup covers", () => {
  const source = counted("1, 2 or 4", "*For a 1-player Scenario:*", "*For a 2-player Scenario:*");
  assert.deepEqual(found(source), [["player-count-setup", "1, 2 or 4"]]);
  assert.match(checkScenario(source)[0].message, /for 4 players/);
});

test("player-count-setup reads the book's wordings", () => {
  for (const [count, ...headings] of [
    ["2--6 Player FFA or 2vs2, 2vs2vs2, 3vs3 Alliance", "*For a 2-player Scenario:*", "*For a 3-6 player Scenario:*"],
    ["2--4, 6 Player FFA", "*For a 2- and 4-player Scenario:*", "*For a 3- and 6-player Scenario:*"],
    ["2 -- 4", "*For a 2-player Scenario:*", "*For a 3 or 4-player Scenario:*"],
    ["2-6", "*For 2-6 players:*"],
    ["2--4", "*Additionally, for 4 players:*"],
    ["2--4", "*For a 2-player Scenario:*"],
    ["2--4", "*For a 2-player Scenario:*", "*For a 3-player Scenario:*", "*For all other games:*"],
    ["4 (2vs2 Alliance)", "*For a 4-player Scenario:*"],
    ["6P FFA, 2v2v2 Alliance.", "*For a 6-player Scenario:*"],
    ["2 or more", "*For a 5-player Scenario:*"],
    ["2 or", "*For a 5-player Scenario:*"],
    ["2--", "*For a 5-player Scenario:*"],
    ["", "*For a 5-player Scenario:*"],
  ]) {
    assert.deepEqual(rules(counted(count, ...headings)), [], count);
  }
});

const scenario = (type: string, body: string): string =>
  `#scenario(\n  type: [${type}],\n  title: [My Title],\n) <x>\n\n${body}`;

test("missing-section asks Clash and Coop scenarios for two sections", () => {
  for (const type of ["Clash Scenario", "Cooperative Scenario"]) {
    assert.deepEqual(found(scenario(type, "")), [
      ["missing-section", "My Title"],
      ["missing-section", "My Title"],
    ]);
    assert.deepEqual(rules(scenario(type, "*Player Count:* 2\n\n== Victory Condition\n")), []);
  }
  assert.deepEqual(rules(scenario("Rampart coop Campaign", "")), []);
  assert.deepEqual(rules(scenario("Alliance Scenario", "")), []);
});

test("placeholder marks what the templates leave", () => {
  for (const name of ["default", "wizard", "campaign"]) {
    const template = readFileSync(`${root}templates/${name}.typ`, "utf8");
    assert.ok(rules(template).includes("placeholder"), name);
  }
  assert.deepEqual(found("  *Author:* ...\n"), [["placeholder", "..."]]);
  assert.deepEqual(rules("  _They would gain an advantage..._\n  You failed... badly.\n"), []);
});

test("comments do not count", () => {
  assert.deepEqual(rules(timed("12 Rounds", "// *14th Round:*")), []);
  assert.deepEqual(rules("/*\n*Author:* ...\n*/\n// - ...\n"), []);
});

test("unfinished text does not throw", () => {
  const template = readFileSync(`${root}templates/default.typ`, "utf8");
  for (let length = 0; length <= template.length; length += 7) checkScenario(template.slice(0, length));
  for (const source of ["", "#scenario(", "== Timed Events\n*", "*Player Count:*", "/* ", '"', "*For a 2-"]) {
    checkScenario(source);
  }
});

test("the book's own scenarios have no findings", () => {
  const files = execFileSync("git", ["ls-files", "clash", "coops", "campaigns", "draft-scenarios"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\n")
    .filter((path) => path.endsWith(".typ") && !path.includes("/translated/"));
  assert.ok(files.length > 30);
  const findings = files.flatMap((path) => {
    const source = readFileSync(root + path, "utf8");
    return found(source).map(([rule, text]) => `${path}: ${rule} ${text}`);
  });
  assert.deepEqual(findings, []);
});
