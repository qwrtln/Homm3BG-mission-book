// Tier 1 tests for the pure logic around the build: the book files, a
// scenario's header and what the compiler answers.

import assert from "node:assert/strict";
import test from "node:test";

import {
  builtStatus,
  type Diagnostic,
  diagnosticsLog,
  errorSpot,
  firstError,
  isLatexDraft,
  parseBook,
  planBuild,
  scenarioHeading,
  withScenarioTitle,
} from "../../shared/build-plan.ts";
import { escapeMarkup, headerArgument, markupToText, withoutComments } from "../../shared/typst-source.ts";

test("a book's scenarios are what it adds from the category directories, in order", () => {
  const book = `#add("sections/intro")
  #add("coops/sentinels")
  // #add("clash/gone")
  #add("draft-scenarios/clash/obelisk")
  #add("draft-scenarios/sections/credits")`;
  assert.deepEqual(parseBook(book), [
    { path: "coops/sentinels.typ", dir: "coops" },
    { path: "draft-scenarios/clash/obelisk.typ", dir: "draft-scenarios/clash" },
  ]);
});

const SOURCE = `#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Bloody Grail],
  image: "images/bloody-grail.png",
) <bloody-grail>
`;

test("the header gives the kind and the title", () => {
  assert.deepEqual(scenarioHeading(SOURCE), { kind: "Clash Scenario", title: "Bloody Grail" });
  assert.equal(scenarioHeading("== Rules"), null);
});

test("an argument is found by name, not inside another argument", () => {
  assert.equal(headerArgument(SOURCE, "image")?.content, "images/bloody-grail.png");
  assert.equal(headerArgument('#scenario(title: [type: [x]], image: "title: y")', "type"), null);
});

test("a new title goes into the header alone, escaped", () => {
  assert.equal(withScenarioTitle(SOURCE, "Half-Way House"), SOURCE.replace("Bloody Grail]", "Half-Way House]"));
  assert.match(withScenarioTitle(SOURCE, "-x # y"), /title: \[\\-x \\# y\]/);
  assert.equal(withScenarioTitle("no header", "X"), "no header");
});

test("plain text stays plain in markup", () => {
  assert.equal(escapeMarkup("a*b_c #d [e] $f"), "a\\*b\\_c \\#d \\[e\\] \\$f");
  assert.equal(escapeMarkup("1. first"), "1\\. first");
  assert.equal(escapeMarkup("= not a heading"), "\\= not a heading");
  assert.equal(escapeMarkup("see https://x.org // no"), "see https://x.org \\// no");
  assert.equal(escapeMarkup("II--III"), "II--III");
  assert.equal(escapeMarkup("a :unit_flying: at 10:30"), "a :#h(0pt)unit\\_flying: at 10:30");
  assert.equal(markupToText(escapeMarkup("a :foo: b")), "a :foo: b");
  assert.equal(markupToText(escapeMarkup("a*b #c")), "a*b #c");
});

test("comments are blanked, addresses and strings kept", () => {
  const source = 'a // b\n"//c" https://d /* e\n*/ f';
  const code = withoutComments(source);
  assert.equal(code.length, source.length);
  assert.equal(code, 'a     \n"//c" https://d     \n   f');
});

test("a draft compiles the drafts book, anything else the Mission Book", () => {
  assert.deepEqual(planBuild("draft-scenarios/clash/x.typ"), {
    main: "draft-scenarios/drafts.typ",
    inputs: { lang: "en", scenario: "draft-scenarios/clash/x" },
  });
  assert.equal(planBuild("templates/default.typ").main, "main.typ");
});

const PATH = "clash/x.typ";
const error = (path: string, range: string, message: string): Diagnostic => ({
  path,
  range,
  message,
  severity: "error",
});

test("an error in the scenario names its line and columns, counted from the compiler's 0", () => {
  const diagnostics = [error("/clash/x.typ", "1:1-1:9", "unknown variable: nonsense")];
  assert.equal(firstError(diagnostics), "clash/x.typ:2: unknown variable: nonsense");
  assert.deepEqual(errorSpot(diagnostics, PATH, "a\n#nonsense\n"), { line: 2, from: 1, to: 9 });
});

test("an error in the book's layout points at the scenario's call that led there", () => {
  const diagnostics: Diagnostic[] = [
    error("/lib/book.typ", "165:22-165:44", "file not found"),
    { path: "/clash/x.typ", range: "0:1-0:14", severity: "hint", message: "while calling map" },
  ];
  assert.deepEqual(errorSpot(diagnostics, PATH, '#map("no.png")'), { line: 1, from: 1, to: 14 });
  assert.equal(diagnosticsLog(diagnostics).split("\n").length, 2);
});

test("an error elsewhere, or none, marks no line", () => {
  assert.equal(errorSpot([error("/lib/book.typ", "1:0-1:1", "x")], PATH, "a"), null);
  assert.equal(errorSpot([], PATH, "a"), null);
  assert.equal(firstError([]), null);
  assert.equal(firstError([error("", "", "The compiler stopped")]), "The compiler stopped");
});

test("the status line counts pages", () => {
  assert.equal(builtStatus(1, 0.2), "Built 1 page in 0.2s.");
  assert.equal(builtStatus(4, 3), "Built 4 pages in 3s.");
});

test("only a .tex path is an old draft", () => {
  assert.ok(isLatexDraft("draft-scenarios/clash/x.tex"));
  assert.ok(!isLatexDraft("draft-scenarios/clash/x.typ"));
  assert.ok(!isLatexDraft(null));
});
