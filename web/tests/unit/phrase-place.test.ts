import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { headingAt, phrasePlace } from "../../shared/phrase-place.ts";
import { repoRoot } from "../helpers/repo.ts";

const rule = { text: "- New rule.\n  - Nested.", item: true, section: "Timed Events" };
const prose = { text: "New prose.", item: false, section: "Timed Events" };

/** The source with the phrase in; `|` marks the cursor's line, at its end. */
function put(marked: string, phrase: typeof rule): string {
  const cursor = marked.slice(0, marked.indexOf("|")).split("\n").length - 1;
  const source = marked.replace("|", "");
  const { from, to, insert, line } = phrasePlace(source, cursor, phrase);
  const text = source.slice(0, from) + insert + source.slice(to);
  assert.equal(text.split("\n")[line - 1].trim(), phrase.text.split("\n")[0], "the line named is the phrase's");
  return text;
}

const BOOK = `#import "/lib/book.typ": *
#columns(2)[
  == Timed Events

  *2nd Round:*
  - One.
    - Under one.
  - Two.

  *3rd Round:*
  - Three. // a comment

  #map("x.png", width: 1cm)[
    #tag(1%, 2%)[Text]
  ]

  == Additional Rules

  - Last.
]

#pagebreak()
`;

const at = (line: string): string => BOOK.replace(line, `${line}|`);

test("away from its section, a rule goes after the section's last one, before a map", () => {
  const expected = BOOK.replace("// a comment\n", "// a comment\n  - New rule.\n    - Nested.\n");
  for (const cursor of ["#import", "- Last.", "#pagebreak()", "== Timed Events", "[Text]"]) {
    assert.equal(put(at(cursor), rule), expected, cursor);
  }
});

test("in its section, a rule goes after the item the cursor is on, at its depth", () => {
  assert.equal(put(at("- One."), rule), BOOK.replace("one.\n", "one.\n  - New rule.\n    - Nested.\n"));
  assert.equal(put(at("- Under one."), rule), BOOK.replace("one.\n", "one.\n    - New rule.\n      - Nested.\n"));
  assert.equal(
    put(at("*3rd Round:*"), rule),
    BOOK.replace("3rd Round:*\n", "3rd Round:*\n  - New rule.\n    - Nested.\n"),
  );
});

test("a blank line takes the phrase and leaves the next label apart", () => {
  assert.equal(
    put(BOOK.replace("Two.\n", "Two.\n|"), rule),
    BOOK.replace("Two.\n\n", "Two.\n  - New rule.\n    - Nested.\n\n"),
  );
});

test("a paragraph stands apart and never parts a label from its list", () => {
  assert.equal(put(at("*2nd Round:*"), prose), BOOK.replace("Two.\n", "Two.\n\n  New prose.\n"));
  assert.equal(put(at("- Last."), prose), BOOK.replace("comment\n", "comment\n\n  New prose.\n"));
});

test("the template's placeholders are filled one after the other", () => {
  const template = readFileSync(join(repoRoot, "templates/default.typ"), "utf8");
  const once = put(`|${template}`, { text: "- A.", item: true, section: "Timed Events" });
  assert.ok(once.includes("*2nd Round:*\n  - A.\n  - ...\n\n"));
  const twice = put(`|${once}`, { text: "- B.", item: true, section: "Timed Events" });
  assert.ok(twice.includes("*2nd Round:*\n  - A.\n  - B.\n\n"));
  const thrice = put(`|${twice}`, { text: "- C.", item: true, section: "Timed Events" });
  assert.ok(thrice.includes("  - B.\n  - C.\n\n  // If there"));
  const goal = put(`|${template}`, { text: "Win.", item: false, section: "Victory Conditions" });
  assert.ok(goal.includes("== Victory Conditions\n\n  Win.\n\n  == Defeat"));
});

test("an empty section takes its first rule under the heading", () => {
  assert.equal(put("|\n== Timed Events\n", rule), "\n== Timed Events\n\n- New rule.\n  - Nested.\n");
});

test("a heading counts in any spelling, and a missing section falls back to the cursor", () => {
  const source = "== wydarzenia czasowe\n\n- A.\n\n== Zasady\n\n- B.\n- C.\n";
  const phrase = { text: "- Nowa.", item: true, section: "Wydarzenia Specjalne", spellings: ["Wydarzenia Czasowe"] };
  const found = phrasePlace(source, 6, phrase);
  assert.deepEqual([found.section, found.line], ["wydarzenia czasowe", 4]);
  const missing = phrasePlace(source, 6, { ...phrase, spellings: [] });
  assert.deepEqual([missing.section, missing.line], [null, 8]);
  assert.equal(phrasePlace("  - Old.", 0, phrase).insert, "\n  - Nowa.");
});

test("the section of a line, and none past the end of the columns", () => {
  const lines = BOOK.split("\n");
  const heading = (text: string) =>
    headingAt(
      BOOK,
      lines.findIndex((line) => line.includes(text)),
    );
  assert.equal(heading("#import"), null);
  assert.equal(heading("3rd Round"), "Timed Events");
  assert.equal(heading("- Last."), "Additional Rules");
  assert.equal(heading("#pagebreak"), null);
});
