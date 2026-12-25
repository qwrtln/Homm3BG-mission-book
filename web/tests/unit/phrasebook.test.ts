import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { phrasebook } from "../../phrasebook-index.ts";
import {
  extractPhrases,
  mergePhrases,
  phraseLine,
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

test("the Timed Events of a campaign or a mechanic of its own are left out, the other sections stay", () => {
  const source = "#scenario(title: [A])\n== Timed Events\n- Event.\n== Additional Rules\n- Rule.\n";
  const found = (path: string) => mergePhrases([{ path, source }]).map((phrase) => phrase.text);
  assert.deepEqual(found("campaigns/a.typ"), ["- Rule."]);
  for (const name of ["close_to_enemies", "sentinels", "the_ambushed_accord"]) {
    assert.deepEqual(found(`coops/${name}.typ`), ["- Rule."]);
    // A renamed scenario would bring its events back.
    assert.ok(existsSync(join(repoRoot, `coops/${name}.typ`)), name);
  }
  assert.deepEqual(found("clash/a.typ"), ["- Event.", "- Rule."]);
});

test("a translation takes its sections from the English source and names them as most translations do", () => {
  const english = "#scenario(title: [A])\n== The Story\nTale.\n== Timed Events\n- Event.\n== Player setup\n- Rule.\n";
  const polish = (setup: string, rule: string) =>
    `#scenario(title: [Ą])\n== Opowieść\nBajka.\n== Wydarzenia Czasowe\n- Zdarzenie.\n== ${setup}\n- ${rule}\n`;
  const phrases = mergePhrases([
    { path: "clash/a.typ", english, source: polish("przygotowanie", "Jeden.") },
    { path: "campaigns/b.typ", english, source: polish("Przygotowanie Graczy", "Dwa.") },
    { path: "coops/c.typ", english, source: polish("Przygotowanie Graczy", "Dwa.") },
    // A heading short: no telling which section is which.
    { path: "clash/d.typ", english, source: "== Opowieść\nBajka.\n" },
  ]);
  assert.deepEqual(
    phrases.map(({ text, section, scenarios }) => [text, section, scenarios.map(({ path }) => path)]),
    [
      ["- Zdarzenie.", "Wydarzenia Czasowe", ["clash/a.typ", "coops/c.typ"]],
      ["- Jeden.", "Przygotowanie Graczy", ["clash/a.typ"]],
      ["- Dwa.", "Przygotowanie Graczy", ["campaigns/b.typ", "coops/c.typ"]],
    ],
  );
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

test("search: the scenario's own category comes first, campaign wording last, typed or not", () => {
  const phrase = (text: string, ...paths: string[]) => ({
    text,
    item: true,
    section: "Additional Rules",
    scenarios: paths.map((path) => ({ title: path, path })),
  });
  const phrases = [
    phrase("- Flag the Obelisk.", "clash/a.typ"),
    phrase("- Flag one Obelisk.", "campaigns/b.typ"),
    phrase("- Once, the Obelisk was a flag.", "coops/c.typ"),
    phrase("- Flag every Obelisk.", "clash/a.typ", "coops/c.typ"),
  ];
  const order = (query: string, category: string | null) =>
    searchPhrases(phrases, query, "", category).map((found) => phrases.indexOf(found));
  assert.deepEqual(order("", "coops"), [2, 3, 0, 1]);
  assert.deepEqual(order("", "clash"), [0, 3, 2, 1]);
  assert.deepEqual(order("", "campaigns"), [1, 0, 2, 3]);
  // The book has no Alliance scenarios.
  assert.deepEqual(order("", "alliances"), [0, 2, 3, 1]);
  assert.deepEqual(order("", null), [0, 2, 3, 1]);
  assert.equal(order("flag obelisk", "clash").at(-1), 1);
  // Among a category's own, the better match still wins.
  assert.deepEqual(order("flag obelisk", "coops").slice(0, 2), [3, 2]);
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

test("a phrase becomes one line for a wizard field, without list markers", () => {
  assert.equal(phraseLine("- Gain 1~:gold:."), "Gain 1~:gold:.");
  assert.equal(
    phraseLine('- Choose one,\n  then stop:\n\n  - the #plain("2nd") Field\n    + or +1~:movement:.'),
    'Choose one, then stop: the #plain("2nd") Field or +1~:movement:.',
  );
  assert.equal(phraseLine("A paragraph\nwrapped."), "A paragraph wrapped.");
});

const SETUP = `#columns(2)[
  == Player Setup

  *Starting Units:*
  - A "Few" chosen :bronze: Units
  - A "Pack" of :silver: ...
  - Search~(2) the :bronze: Neutral Deck.

  *Town Buildings:*
  - Citadel

  *Additional Bonus:*
  - 1~:morale_positive:
]
`;

test("the lines under Starting Units are a section of their own, those under other labels are not", () => {
  const found = extractPhrases(SETUP).map(({ section, text, units }) => [section, text, units ?? false]);
  assert.deepEqual(found, [
    ["Starting Units", '- A "Few" chosen :bronze: Units', true],
    ["Starting Units", "- Search~(2) the :bronze: Neutral Deck", true],
    ["Player Setup", "- Citadel", false],
    ["Player Setup", "- 1~:morale_positive:", false],
  ]);
});

test("a translation's label names its Starting Units, with or without French's space", () => {
  const french = (label: string) => SETUP.replace("Player Setup", "Mise en Place").replace("*Starting Units:*", label);
  const scenario = (path: string, label: string) => ({ path, source: french(label), english: SETUP });
  const merged = mergePhrases([
    scenario("clash/a.typ", "*Unités de Départ :*"),
    scenario("clash/b.typ", "*Unités de Départ :*"),
    scenario("clash/c.typ", "*Unités de Départ:*"),
  ]);
  const units = merged.filter((phrase) => phrase.units);
  assert.equal(units.length, 2);
  assert.ok(units.every((phrase) => phrase.section === "Unités de Départ" && phrase.scenarios.length === 3));
});

test("the book's Starting Units are offered, without the templates' blanks", () => {
  const units = phrasebook(repoRoot).filter((phrase) => phrase.units);
  const texts = units.map((phrase) => phrase.text);
  assert.ok(texts.includes('- A "Few" of the cheapest :silver: Units'));
  assert.ok(texts.every((text) => !text.includes("...") && !/Citadel|Dwelling/.test(text)));
});

test("content inside a layout wrapper's parentheses is kept, and arguments and other calls are not", () => {
  const source = `#import "/lib/book.typ": *

#pad(bottom: -14.5pt, columns(2)[
  == Additional Rules

  - Inside a nested call.
  - A #box(inset: (x: 1pt), [boxed]) word and #text(fill: red, [a red]) one.

  #pad(bottom: -12pt, game-table(header: ([Die],), [Cell]))

  #align(center, picture("art/x.png", caption: [Caption]))
])

#align(center, [
  == Victory Conditions

  Win.
])
`;
  assert.deepEqual(
    extractPhrases(source).map(({ section, text }) => [section, text]),
    [
      ["Additional Rules", "- Inside a nested call."],
      ["Additional Rules", "- A boxed word and a red one."],
      ["Victory Conditions", "Win."],
    ],
  );
});
