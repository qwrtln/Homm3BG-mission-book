import assert from "node:assert/strict";
import test from "node:test";

import { phrasebook } from "../../phrasebook-index.ts";
import {
  extractPhrases,
  mergePhrases,
  phraseInsertion,
  phraseRuns,
  phraseSections,
  searchPhrases,
} from "../../shared/phrasebook.ts";
import { repoRoot } from "../helpers/repo.ts";

const SOURCE = `#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [1\\. Probe],
  image: "images/x.png",
) <probe>

#columns(2)[
  *Author:* Someone

  _Flavor text about an Obelisk._

  == Map setup

  Take the following Map Tiles:
  - 1 × Center (VI--VII) Map Tile // a comment

  #v(1fr)

  #align(center, picture("art/x.png", width: 50%))

  == Victory Condition

  *1st Round:*
  - Flag the #box[random] Obelisk#footnote[Not this.] to gain 2~:gold:.
    Then stop.
    - A nested item.

  == The Story

  A long tale.
]

#game-table(title: [Table], [cell])
#map("x.png", width: 1cm)[#label(1%, 2%)[S4]]
`;

test("extraction keeps the rules' items and paragraphs, and no layout", () => {
  assert.deepEqual(extractPhrases(SOURCE), [
    { text: "Take the following Map Tiles:", item: false, section: "Map Setup" },
    { text: "- 1 × Center (VI--VII) Map Tile", item: true, section: "Map Setup" },
    {
      text: "- Flag the random Obelisk to gain 2~:gold:.\n  Then stop.\n  - A nested item.",
      item: true,
      section: "Victory Conditions",
    },
  ]);
});

test("an identical wording is one phrase with every scenario that uses it", () => {
  const source = (title: string) => `#scenario(title: [${title}])\n== Additional Rules\n- Same rule.\n`;
  const merged = mergePhrases([
    { path: "clash/a.typ", source: source("A") },
    { path: "coops/b.typ", source: source("B") },
  ]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].scenarios, [
    { title: "A", path: "clash/a.typ" },
    { title: "B", path: "coops/b.typ" },
  ]);
});

test("search: every word starts a word, better matches first, a section narrows", () => {
  const phrase = (text: string, section = "Additional Rules") => ({ text, item: true, section, scenarios: [] });
  const phrases = [
    phrase("- Obelisks are flagged once."),
    phrase("- Flag the Obelisk."),
    phrase("- Gain 1~:building_materials:.", "Timed Events"),
    phrase('- The *[#plain("2nd") Obelisk]* gives gold.'),
  ];
  const texts = (query: string, section?: string) => searchPhrases(phrases, query, section).map((p) => p.text);

  assert.deepEqual(texts("OBELISK flag"), ["- Flag the Obelisk.", "- Obelisks are flagged once."]);
  assert.deepEqual(texts("building mat"), ["- Gain 1~:building_materials:."]);
  assert.deepEqual(texts(":building_materials:"), ["- Gain 1~:building_materials:."]);
  assert.deepEqual(texts("2nd obelisk"), [phrases[3].text]);
  assert.deepEqual(texts("obelisk dragon"), []);
  assert.deepEqual(texts("", "Timed Events"), ["- Gain 1~:building_materials:."]);
  assert.deepEqual(phraseSections(phrases), ["Additional Rules", "Timed Events"]);
});

test("markup draws as bold, italic, glyphs and nested lines", () => {
  assert.deepEqual(phraseRuns("- *Bold:* 2~:gold: -- _it_\\*\n  on\n  - sub"), [
    { text: "Bold:", bold: true, italic: false },
    { text: " 2\u00a0", bold: false, italic: false },
    { glyph: "gold" },
    { text: " \u2013 ", bold: false, italic: false },
    { text: "it", bold: false, italic: true },
    { text: "* on", bold: false, italic: false },
    { break: true },
    { text: "• sub", bold: false, italic: false },
  ]);
});

test("a sized glyph draws and searches by its name", () => {
  assert.deepEqual(phraseRuns(":might-12:"), [{ glyph: "might" }]);
  const phrase = { text: "- 1 :might-12: Card", item: true, section: "AI Hero Setup", scenarios: [] };
  assert.deepEqual(searchPhrases([phrase], "might card"), [phrase]);
});

test("insertion takes a blank line, or starts a new one, at the line's indentation", () => {
  const item = { text: "- Rule.\n  More.", item: true };
  assert.equal(phraseInsertion(item, "    "), "- Rule.\n      More.");
  assert.equal(phraseInsertion(item, "  - Old"), "\n  - Rule.\n    More.");
  assert.equal(phraseInsertion({ text: "Prose.", item: false }, "  Old."), "\n\n  Prose.");
});

test("the real book gives many phrases, with no layout left in them", () => {
  const phrases = phrasebook(repoRoot);
  assert.ok(phrases.length > 200, `only ${phrases.length} phrases`);
  for (const { text, scenarios, section } of phrases) {
    assert.ok(!/(?<!\\)#(?!plain\()[a-z]/.test(text), `a command is left in: ${text}`);
    assert.ok(!/\bpicture\(|\.png"/.test(text), `a picture is left in: ${text}`);
    assert.ok(!/\*(Author|Source):\*/.test(text), `a header line is left in: ${text}`);
    assert.ok(!/stor(y|ies)/i.test(section), section);
    for (const { path } of scenarios) assert.match(path, /^(clash|coops|campaigns)\/[^/]+\.typ$/);
  }
  assert.ok(searchPhrases(phrases, "remove black cubes", "Timed Events").length > 0);
});
