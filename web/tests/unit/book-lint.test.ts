import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { lintBook } from "../../shared/book-lint.ts";
import type { Finding } from "../../shared/finding.ts";

const ROOT = join(import.meta.dirname, "../../..");

/** The source with every finding's fix applied, last first so the offsets hold. */
function fixed(source: string, findings: Finding[] = lintBook(source)): string {
  return findings
    .flatMap((found) => found.fix?.changes ?? [])
    .sort((a, b) => b.from - a.from)
    .reduce((text, { from, to, insert }) => text.slice(0, from) + insert + text.slice(to), source);
}

const rules = (source: string): string[] => lintBook(source).map((found) => found.rule);

/** Each rule reports `source` once, over `marked`, and its fix gives `result`. */
const CASES: [rule: string, source: string, marked: string, result: string][] = [
  ["tabs", "a\tb\n", "\t", "a  b\n"],
  ["trailing-whitespace", "text  \nmore\n", "  ", "text\nmore\n"],
  ["trailing-whitespace", "text\u00a0\n", "\u00a0", "text\n"],
  ["final-newline", "one\ntwo", "o", "one\ntwo\n"],
  ["book-caps", "Draw a card.\n", "card", "Draw a Card.\n"],
  ["book-caps", "All heroes move.\n", "heroes", "All Heroes move.\n"],
  ["book-caps", "Two decks.\n", "decks", "Two Decks.\n"],
  ["book-caps", "a\u00a0tile\n", "tile", "a\u00a0Tile\n"],
  ["book-caps", "Visit an obelisk.\n", "obelisk", "Visit an Obelisk.\n"],
  ["book-caps", "All obelisks glow.\n", "obelisks", "All Obelisks glow.\n"],
  ["book-caps", "Roll an attack die.\n", "attack die", "Roll an Attack Die.\n"],
  ["book-caps", "Roll two attack dice.\n", "attack dice", "Roll two Attack Dice.\n"],
  ["book-caps", "Roll an Attack die.\n", "Attack die", "Roll an Attack Die.\n"],
  ["book-caps", "Roll two attack Dice.\n", "attack Dice", "Roll two Attack Dice.\n"],
  ["book-caps", "Roll an attack~die.\n", "attack~die", "Roll an Attack~Die.\n"],
  ["hard-space", "Gain 2 :gold: now.\n", "2 :gold:", "Gain 2~:gold: now.\n"],
  ["roman-range", "Tiles (IV-V) only.\n", "-", "Tiles (IV--V) only.\n"],
];

test("each rule marks its problem and fixes it", () => {
  for (const [rule, source, marked, result] of CASES) {
    const found = lintBook(source);
    assert.deepEqual(rules(source), [rule], JSON.stringify(source));
    assert.equal(source.slice(found[0].from, found[0].to), marked);
    assert.equal(found[0].severity, "error");
    assert.equal(fixed(source), result);
    assert.deepEqual(lintBook(result), []);
  }
});

test("text that CI passes gives nothing", () => {
  const clean = [
    "",
    "card at the start of a line\n",
    "A Card, a discard and cardboard.\n",
    'See tile("a.png") and (card).\n',
    "a cardé\n",
    "#let x = the card\n",
    "#if the card [x]\n",
    "#import the card\n",
    "the card // no-check-caps\n",
    "2 :gold: // no-check-hard-space\n",
    "An Obelisk, an Attack Die and two Attack Dice.\n",
    "Roll a die or two dice, in attack or in defense, an :attack: die.\n",
    "An attack diet, a counterattack die.\n",
    "Roll the attack die // no-check-caps\n",
    "2~:gold: and two :gold: (IV--V) IV-V\n",
    "a\ufeff\n",
  ];
  for (const source of clean) assert.deepEqual(lintBook(source), [], JSON.stringify(source));
});

test("an exemption counts only at the line's end, and only for its rule", () => {
  assert.deepEqual(rules("the card // no-check-caps \n"), ["book-caps", "trailing-whitespace"]);
  assert.ok(rules("the card // no-check-caps more\n").includes("book-caps"));
  assert.deepEqual(rules("2 :gold: card // no-check-caps\n"), ["hard-space"]);
  assert.deepEqual(rules("2 :gold: a card // no-check-hard-space\n"), ["book-caps"]);
  // An indented line of code is read, as CI reads it.
  assert.deepEqual(rules("  #let x = the card\n"), ["book-caps"]);
});

test("problems that share a place go away one fix after another", () => {
  for (const source of ["a\t\n", "a \t \n", "\t2 :unit: and 3 :gold:  \n", "x (I-III) a unit"]) {
    let text = source;
    for (let found = lintBook(text); found.length > 0; found = lintBook(text)) {
      const next = fixed(text, found.slice(0, 1));
      assert.notEqual(next, text, JSON.stringify(source));
      text = next;
    }
  }
});

test("no tracked English .typ file of the book has a finding", () => {
  const files = execFileSync("git", ["ls-files", "*.typ"], { cwd: ROOT, encoding: "utf8" })
    .split("\n")
    .filter((file) => file && !file.includes("translated/"));
  assert.ok(files.length > 20, "git listed too few files");
  const hits = files.flatMap((file) =>
    lintBook(readFileSync(join(ROOT, file), "utf8")).map((found) => `${file}@${found.from} ${found.rule}`),
  );
  assert.deepEqual(hits, []);
});
