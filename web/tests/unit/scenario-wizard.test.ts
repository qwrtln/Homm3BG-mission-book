// Tier 1 check of the start wizard's generator: the escaping, the Player
// Count wording, and filling the real templates/wizard.typ.
//
// To see the fully answered scenario, e.g. to paste it into the editor:
//   PRINT_SCENARIO=1 node --test --test-name-pattern "every field" "web/tests/unit/scenario-wizard.test.ts"

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { withScenarioTitle } from "../../shared/build-plan.ts";
import { LANGUAGE_CODES } from "../../shared/languages.ts";
import { mapCommands } from "../../shared/map-place.ts";
import { DRAFT_CATEGORIES, withScenarioKind } from "../../shared/scenario-name.ts";
import { SCENARIO_TEXT, templatePath } from "../../shared/scenario-text/index.ts";
import {
  BUILDINGS,
  escapeTypst,
  fillScenarioTemplate,
  formatPlayerCount,
  INCOME_TRACK,
  MAX_PER_PLAYER,
  OPTIONAL_PARTS,
  TemplateAnchorError,
  WIZARD_CATEGORIES,
} from "../../shared/scenario-wizard.ts";
import {
  eventTarget,
  initialWizardFields,
  relanguagedUnits,
  retiledTerrains,
  ruleTarget,
  stepped,
  stepperText,
  terrainNumbers,
  terrainsIn,
  terrainText,
  withTerrain,
} from "../../shared/wizard-fields.ts";
import { readRepoFile, repoRoot } from "../helpers/repo.ts";

const template = readRepoFile(templatePath("wizard", "en"));

// --- constants ------------------------------------------------------------------

test("the wizard offers every draft category except campaigns", () => {
  assert.deepEqual(
    WIZARD_CATEGORIES,
    DRAFT_CATEGORIES.filter((category) => category !== "campaigns"),
  );
});

test("the income track holds the board's values", () => {
  assert.deepEqual(INCOME_TRACK.gold, [10, 15, 20, 25, 30, 35, 40, 45]);
  assert.deepEqual(INCOME_TRACK.building_materials, [0, 2, 4, 6, 8, 10, 12, 14]);
  assert.deepEqual(INCOME_TRACK.valuables, [0, 1, 2, 3, 4, 5, 6, 7]);
});

test("the buildings come in their fixed order", () => {
  assert.deepEqual(
    BUILDINGS.map((building) => building.key),
    [
      "bronze",
      "silver",
      "golden",
      "city_hall",
      "citadel",
      "mage_guild",
      "building_special_tent",
      "building_special_gears",
    ],
  );
});

test("a building has a dark glyph exactly when its -yellow file exists", () => {
  for (const building of BUILDINGS) {
    const yellow = `${building.glyph}-yellow`;
    const exists = existsSync(join(repoRoot, "assets", "glyphs", `${yellow}.svg`));
    assert.equal(building.darkGlyph, exists ? yellow : null, building.key);
  }
});

test("a Dwelling glyph keeps the default size, a faction building glyph is drawn at 12 points, both joined by a hard space", () => {
  for (const building of BUILDINGS) {
    const output = SCENARIO_TEXT.en.buildings[building.key];
    if (output.endsWith("~Dwelling")) {
      assert.match(output, /^:[a-z_]+:~Dwelling$/, building.key);
    } else if (output.startsWith(":")) {
      assert.match(output, /^:[a-z_]+-12:~Building$/, building.key);
    }
  }
});

// --- escapeTypst ----------------------------------------------------------------

test("full mode escapes each sign Typst reads", () => {
  for (const sign of ["\\", "#", "$", "*", "_", "<", ">", "@", "`", "~", "[", "]"]) {
    assert.equal(escapeTypst(`a ${sign} b`, "full"), `a \\${sign} b`, sign);
  }
  assert.equal(escapeTypst('#image("x")', "full"), '\\#image("x")');
});

test("keep-markup mode keeps bold, italics, glyphs and escapes", () => {
  for (const text of ["*Obelisk:* roll _once_", "gain 1~:movement: and :gold-12:", "a \\# b", "II--III"]) {
    assert.equal(escapeTypst(text, "keep-markup"), text);
  }
});

test("keep-markup mode escapes code, labels and a lone * or _", () => {
  assert.equal(escapeTypst("#1 $2 <x> @y `z [w]", "keep-markup"), "\\#1 \\$2 \\<x\\> \\@y \\`z \\[w\\]");
  assert.equal(escapeTypst("5 * 5", "keep-markup"), "5 \\* 5");
  assert.equal(escapeTypst("_open", "keep-markup"), "\\_open");
  assert.equal(escapeTypst("end \\", "keep-markup"), "end \\\\");
});

test("keep-markup mode joins a number to its glyph with a hard space", () => {
  assert.equal(escapeTypst("pay 2 :gold: now", "keep-markup"), "pay 2~:gold: now");
});

// --- formatPlayerCount ----------------------------------------------------------

test("player counts read as a number, a range or a list", () => {
  assert.equal(formatPlayerCount([2]), "2");
  assert.equal(formatPlayerCount([2, 3, 4]), "2--4");
  assert.equal(formatPlayerCount([2, 3]), "2 or 3");
  assert.equal(formatPlayerCount([1, 2, 4]), "1, 2 or 4");
  assert.equal(formatPlayerCount([1, 2, 3, 4, 6]), "1--4 or 6");
});

test("player counts are sorted and deduplicated", () => {
  assert.equal(formatPlayerCount([4, 2, 3, 2]), "2--4");
});

// --- fillScenarioTemplate -------------------------------------------------------

// What a null takes out: the Map Tile Pool line, and the three sections a
// scenario need not have.
const OPTIONAL_TEXTS = [
  "\n\n  *Map Tile Pool:* Each player takes X [random] Near/Far Map (A--B) Tiles ...",
  "\n\n  == Defeat Conditions\n\n  ...",
  "\n\n  == Timed Events\n\n  *2nd Round:*\n  - ...\n  - ...",
  "\n\n  == Additional Rules\n\n  - ...",
];
const bare = OPTIONAL_TEXTS.reduce((text, part) => text.replace(part, ""), template);

/**
 * The template's lines that differ from `output`'s, compared line by line.
 *
 * @param output the filled template
 */
function changedLines(output: string): string[] {
  const before = template.split("\n");
  const after = output.split("\n");
  assert.equal(after.length, before.length, "the line count changed");
  return after.filter((line, i) => line !== before[i]);
}

test("with only a name and category, only the title, label and kind change", () => {
  const output = fillScenarioTemplate(template, { name: "Iron Pass", category: "clash" });
  assert.equal(output, withScenarioKind(withScenarioTitle(template, "Iron Pass"), "clash"));
  assert.deepEqual(changedLines(output), ["  type: [Clash Scenario],", "  title: [Iron Pass],", ") <iron-pass>"]);
});

test("with rounds as well, only the length line changes besides", () => {
  const output = fillScenarioTemplate(template, { name: "Iron Pass", category: "coops", rounds: 12 });
  assert.deepEqual(changedLines(output), ["  title: [Iron Pass],", ") <iron-pass>", "  12 Rounds"]);
});

/** Every field answered. Printed by PRINT_SCENARIO=1, see the header. */
const FULL_ANSWERS = {
  name: "Iron Pass",
  category: "clash",
  author: "Jan & Ann_B",
  headerImage: "assets/images/iron_pass.png",
  lore: 'The "pass" is closed.\nOnly the #1 bold cross it.\n\nWinter — comes.',
  rounds: 12,
  playerCounts: [2, 3, 4],
  income: { gold: 15, building_materials: null, valuables: 1 },
  resources: { gold: 20, building_materials: 6, valuables: null },
  startingUnits: 'A "Pack" of the cheapest :bronze: Units\n\nA "Few" of the most expensive :bronze: Units',
  buildings: ["mage_guild", "bronze", "building_special_tent"],
  tilePool: { far: 2, near: 1 },
  mapSetup: { starting: 2, far: 4, near: 0, center: 1 },
  victory: "Take control of the enemy Town.\nAny Town counts.\n\nOr defeat every Hero.",
  defeat: "At end of Round 12 the game ends in a draw.",
  timedEvents: [
    { round: 6, text: "Each player gains 2 :gold: and 1 :valuables:" },
    { round: 2, text: "The *Obelisk* player gains 1~:movement:\nReveal a Field" },
  ],
  rules: ["You may pay 2 :building_materials: instead of 1 :valuables:.", "", "No Grail.\n\nThis lasts all game."],
  maps: [
    { path: "assets/maps/iron_pass_2p.png", counts: [2] },
    { path: "assets/maps/iron_pass_3-4p.png", counts: [4, 3] },
  ],
};

/**
 * The text of one section, from its heading to the next one.
 *
 * @param source the scenario text
 * @param heading the section heading
 */
function section(source: string, heading: string): string {
  const start = source.indexOf(`== ${heading}\n`);
  assert.ok(start >= 0, `no ${heading} section`);
  const next = source.indexOf("\n  == ", start + 1);
  return source.slice(start, next < 0 ? undefined : next).trim();
}

const lines = (...parts: string[]) => parts.join("\n");

test("with every field answered, each answer lands in its section", () => {
  const output = fillScenarioTemplate(template, FULL_ANSWERS);
  if (process.env.PRINT_SCENARIO) console.log(output);

  assert.doesNotMatch(output, /\.\.\.|W × Starting|your_map/, "a placeholder is still in the output");
  assert.ok(output.includes('  image: "images/iron_pass.png",\n'));
  assert.ok(output.includes("*Author:* Jan & Ann\\_B\n"));
  assert.ok(output.includes('_The "pass" is closed. Only the \\#1 bold cross it. Winter — comes._\n'));
  assert.equal(section(output, "Scenario Length"), lines("== Scenario Length", "", "  12 Rounds"));

  const setup = section(output, "Player Setup");
  for (const expected of [
    "*Player Count:* 2--4\n",
    "*Starting Resources:* 20~:gold:, 6~:building_materials:\n",
    "*Starting Income:* 15~:gold:, 0~:building_materials:, 1~:valuables:\n",
    lines(
      "*Starting Units:*",
      '  - A "Pack" of the cheapest :bronze: Units',
      '  - A "Few" of the most expensive :bronze: Units',
    ),
    "*Town Buildings:* :bronze:~Dwelling, Mage Guild, :building_special_tent-12:~Building\n",
    "*Map Tile Pool:* Each player takes 2 random Far (II--III) Map Tiles and 1 random Near (IV--V) Map Tile",
  ]) {
    assert.ok(setup.includes(expected), expected);
  }

  assert.ok(
    section(output, "Map Setup").endsWith(
      lines("  - 2 × Starting (I) Map Tiles", "  - 4 × Far (II--III) Map Tiles", "  - 1 × Center (VI--VII) Map Tile"),
    ),
  );
  assert.equal(
    section(output, "Victory Conditions"),
    lines(
      "== Victory Conditions",
      "",
      "  Take control of the enemy Town. Any Town counts.",
      "",
      "  Or defeat every Hero.",
    ),
  );
  assert.equal(
    section(output, "Timed Events"),
    lines(
      "== Timed Events",
      "",
      "  *2nd Round:*",
      "  - The *Obelisk* player gains 1~:movement:",
      "  - Reveal a Field",
      "",
      "  *6th Round:*",
      "  - Each player gains 2~:gold: and 1~:valuables:",
    ),
  );
  assert.ok(
    section(output, "Additional Rules").startsWith(
      lines(
        "== Additional Rules",
        "",
        "  - You may pay 2~:building_materials: instead of 1~:valuables:.",
        "  - No Grail.",
        "",
        "    This lasts all game.",
        "]",
      ),
    ),
  );
  assert.ok(
    output
      .trimEnd()
      .endsWith(
        lines(
          "#pagebreak()",
          '#map("iron_pass_2p.png", width: 12.6cm, at: (10.5cm, 14cm), caption: [2-PLAYER SCENARIO])',
          "",
          "#pagebreak()",
          '#map("iron_pass_3-4p.png", width: 12.6cm, at: (10.5cm, 14cm), caption: [3/4-PLAYER SCENARIO])',
        ),
      ),
  );
});

test("a lore text with a blank line becomes one italic paragraph", () => {
  const output = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    lore: "First paragraph.\n\nSecond paragraph.\r\nStill second.",
  });
  assert.ok(output.includes("\n  _First paragraph. Second paragraph. Still second._\n"));
});

test("a Starting Resource of 0 is left out, while a 0 Starting Income is written", () => {
  const output = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    resources: { gold: 10, building_materials: 0, valuables: 2 },
    income: { gold: 10, building_materials: 0, valuables: 0 },
  });
  assert.ok(output.includes("*Starting Resources:* 10~:gold:, 2~:valuables:\n"));
  assert.ok(output.includes("*Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:\n"));
});

test("Starting Resources of all 0 write None", () => {
  const output = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    resources: { gold: 0, building_materials: 0, valuables: null },
  });
  assert.ok(output.includes("*Starting Resources:* None\n"));
});

test("a null takes each optional part out, and nothing else", () => {
  for (const part of OPTIONAL_TEXTS) assert.ok(template.includes(part), part);
  const nulls = Object.fromEntries(OPTIONAL_PARTS.map((part) => [part, null]));
  const output = fillScenarioTemplate(template, { name: "Iron Pass", category: "clash", ...nulls });
  assert.equal(output, withScenarioKind(withScenarioTitle(bare, "Iron Pass"), "clash"));
});

test("tilePool null removes the Map Tile Pool line and keeps one blank line", () => {
  const output = fillScenarioTemplate(template, { name: "Iron Pass", category: "clash", tilePool: null });
  assert.ok(!output.includes("Map Tile Pool"));
  assert.ok(output.includes("*Town Buildings:* :bronze: Dwelling ...\n\n  == Map Setup"));
});

// Whitespace counts as empty, whatever sort it is.
const BLANKS = {
  none: { defeat: null, timedEvents: null, rules: null },
  blank: { defeat: " \n\t\u00a0\n ", timedEvents: [{ round: 3, text: " \n " }], rules: ["", " \n\t"] },
  empty: { defeat: "", timedEvents: [], rules: [] },
};

for (const language of LANGUAGE_CODES) {
  const source = readRepoFile(templatePath("wizard", language));
  const { anchors, headings, eventHeading } = SCENARIO_TEXT[language];
  const answers = { name: "Iron Pass", category: "clash", ...BLANKS.none };

  for (const [section, anchor] of [
    ["defeat", anchors.defeat],
    ["events", anchors.timedEvents],
    ["rules", anchors.rules],
  ] as const) {
    test(`${language}: empty ${section} write no heading, no placeholder and no gap`, () => {
      const heading = `== ${headings[section]}`;
      assert.ok(source.includes(heading) && source.includes(anchor), "the template lost the section");
      const outputs = Object.values(BLANKS).map((blank) => fillScenarioTemplate(source, { ...answers, ...blank }));
      for (const output of outputs) {
        assert.equal(output, outputs[0]);
        assert.ok(!output.includes(heading), heading);
        assert.ok(!output.includes(anchor), anchor);
        assert.doesNotMatch(output, /\n[ \t]*\n[ \t]*\n/, "two blank lines in a row");
        assert.doesNotMatch(output, /\n\s*\n\]/, "a blank line before the end of the columns");
      }
    });
  }

  test(`${language}: one of the three sections alone stands between its neighbors`, () => {
    const events = fillScenarioTemplate(source, { ...answers, timedEvents: [{ round: 3, text: "x" }] });
    assert.ok(
      events.includes(`== ${headings.victory}\n\n  ...\n\n  == ${headings.events}\n\n  ${eventHeading(3)}\n  - x\n]`),
      events,
    );
    const rules = fillScenarioTemplate(source, { ...answers, defeat: "y", rules: ["x"] });
    assert.ok(rules.includes(`== ${headings.defeat}\n\n  y\n\n  == ${headings.rules}\n\n  - x\n]`), rules);
  });
}

test("Sea and Subterranean Map Tiles are written; with neither, nothing changes", () => {
  const plain = { name: "Iron Pass", category: "clash", tilePool: { far: 2, near: 3 } };
  const mapSetup = { starting: 2, far: 3, near: { perPlayer: 2 }, center: 3 };
  const output = fillScenarioTemplate(template, {
    ...plain,
    tilePool: { ...plain.tilePool, terrains: { near: { sea: 1, subterranean: 1 } } },
    mapSetup: { ...mapSetup, terrains: { near: { sea: 1 }, center: { subterranean: 3 } } },
  });
  assert.ok(
    output.includes(
      "Each player takes 2 random Far (II--III) Map Tiles and 3 random Near (IV--V) Map Tiles, one of which must be Sea and one Subterranean\n",
    ),
  );
  assert.ok(
    output.includes(
      lines(
        "  - 2 × Starting (I) Map Tiles",
        "  - 3 × Far (II--III) Map Tiles",
        "  - 2P × Near (IV--V) Map Tiles, P of which must be Sea",
        "  - 3 × Subterranean Center (VI--VII) Map Tiles",
      ),
    ),
  );
  assert.equal(
    fillScenarioTemplate(template, {
      ...plain,
      tilePool: { ...plain.tilePool, terrains: {} },
      mapSetup: { ...mapSetup, terrains: { near: { sea: 0, subterranean: 0 } } },
    }),
    fillScenarioTemplate(template, { ...plain, mapSetup }),
  );
});

test("a per-player map setup count writes P or kP, always plural, and the intro explains P", () => {
  const output = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    mapSetup: { starting: { perPlayer: 1 }, far: { perPlayer: 2 }, near: 1, center: { perPlayer: MAX_PER_PLAYER } },
  });
  assert.ok(
    section(output, "Map Setup").endsWith(
      lines(
        "layout (P stands for the number of players):",
        "  - P × Starting (I) Map Tiles",
        "  - 2P × Far (II--III) Map Tiles",
        "  - 1 × Near (IV--V) Map Tile",
        "  - 6P × Center (VI--VII) Map Tiles",
      ),
    ),
  );
});

test("a map setup with only per-player counts is answered, and one without P keeps the plain intro", () => {
  const onlyP = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    mapSetup: { starting: 0, far: 0, near: 0, center: { perPlayer: 1 } },
  });
  assert.ok(onlyP.includes("\n  - P × Center (VI--VII) Map Tiles\n"));
  assert.ok(!onlyP.includes("W × Starting"));

  const plain = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    mapSetup: { starting: 2, far: 0, near: 0, center: 0 },
  });
  assert.ok(plain.includes("in the Scenario map layout:\n"));
});

test("a map caption names the layout for every player count, or the counts it is for", () => {
  const caption = (counts: number[]) =>
    /caption: \[([^\]]*)\]/.exec(
      fillScenarioTemplate(template, {
        name: "Iron Pass",
        category: "clash",
        maps: [{ path: "assets/maps/iron_pass.png", counts }],
      }),
    )?.[1];
  assert.equal(caption([]), "SCENARIO MAP LAYOUT");
  assert.equal(caption([3]), "3-PLAYER SCENARIO");
  assert.equal(caption([4, 2]), "2/4-PLAYER SCENARIO");
  assert.equal(caption([2, 3, 4, 3]), "2/3/4-PLAYER SCENARIO");
});

test("a map for every player count is captioned as the Scenario map layout", () => {
  const output = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    maps: [{ path: "assets/maps/iron_pass.png", counts: [] }],
  });
  assert.ok(output.includes("]\n\n#pagebreak()\n"), "the map comes after the columns");
  assert.ok(
    output.includes('#map("iron_pass.png", width: 12.6cm, at: (10.5cm, 14cm), caption: [SCENARIO MAP LAYOUT])'),
  );
});

test("every map the wizard writes can be dragged on the PDF", () => {
  const output = fillScenarioTemplate(template, {
    name: "Iron Pass",
    category: "clash",
    maps: [
      { path: "assets/maps/iron_pass_2p.png", counts: [2] },
      { path: "assets/maps/iron_pass_3p.png", counts: [3] },
    ],
  });
  assert.deepEqual(
    mapCommands(output).map(({ name }) => name),
    ["iron_pass_2p.png", "iron_pass_3p.png"],
  );
});

test("no buildings ticked writes None", () => {
  const output = fillScenarioTemplate(template, { name: "Iron Pass", category: "clash", buildings: [] });
  assert.ok(output.includes("*Town Buildings:* None\n"));
});

test("a missing anchor throws a TemplateAnchorError", () => {
  const broken = template.replace("*Player Count:* ...", "*Player Count:* TBD");
  assert.throws(
    () => fillScenarioTemplate(broken, { name: "Iron Pass", category: "clash", playerCounts: [2] }),
    (error) => error instanceof TemplateAnchorError && error.name === "TemplateAnchorError",
  );
  // A skipped field needs no anchor.
  assert.doesNotThrow(() => fillScenarioTemplate(broken, { name: "Iron Pass", category: "clash" }));
});

test("a campaign is refused", () => {
  assert.throws(() => fillScenarioTemplate(template, { name: "Iron Pass", category: "campaigns" }));
});

// --- languages ------------------------------------------------------------------

test("player counts join in the wording of the language asked for", () => {
  for (const language of LANGUAGE_CODES) {
    const text = SCENARIO_TEXT[language];
    assert.equal(formatPlayerCount([2, 3], language), text.either(["2", "3"]), language);
    assert.equal(formatPlayerCount([2, 3], text), text.either(["2", "3"]), language);
  }
});

test("a template that names a language is filled in that language", () => {
  const text = SCENARIO_TEXT.pl;
  // The English template under a Polish marker, with the Polish placeholders where they differ.
  let polish = `#set text(lang: "pl")\n${template}`;
  for (const [field, anchor] of Object.entries(SCENARIO_TEXT.en.anchors)) {
    polish = polish.replace(anchor, () => text.anchors[field as keyof typeof text.anchors]);
  }
  const output = fillScenarioTemplate(polish, {
    name: "Iron Pass",
    category: "coops",
    author: "Ann",
    rounds: 12,
    buildings: ["citadel"],
    tilePool: { far: 1, near: 0 },
    timedEvents: [{ round: 2, text: "x" }],
  });
  for (const expected of [
    text.kinds.coops,
    `${text.labels.author} Ann`,
    text.rounds(12),
    `${text.labels.buildings} ${text.buildings.citadel}`,
    `${text.labels.tilePool} ${text.tilePool(1, 0)}`,
    `${text.eventHeading(2)}\n  - x`,
  ]) {
    assert.ok(output.includes(expected), expected);
  }
});

test("Starting Units still on a language's default follow a change of language; typed ones stay", () => {
  for (const from of LANGUAGE_CODES) {
    assert.equal(initialWizardFields(from).units, SCENARIO_TEXT[from].defaultUnits, from);
    for (const to of LANGUAGE_CODES) {
      assert.equal(relanguagedUnits(SCENARIO_TEXT[from].defaultUnits, from, to), SCENARIO_TEXT[to].defaultUnits);
      assert.equal(relanguagedUnits("my Units", from, to), "my Units");
      assert.equal(relanguagedUnits("", from, to), "");
    }
  }
});

test("keep-markup mode keeps the book's #plain ordinals, and no other command", () => {
  assert.equal(escapeTypst('the #plain("2nd") Obelisk', "keep-markup"), 'the #plain("2nd") Obelisk');
  assert.equal(escapeTypst('#plain("a") #panic()', "keep-markup"), '#plain("a") \\#panic()');
  assert.equal(escapeTypst('#plain("]#x")', "keep-markup"), '\\#plain("\\]\\#x")');
});

test("a suggestion goes to the focused or first picked Round, and the first empty or a new rule field", () => {
  assert.equal(eventTarget({ selectedRounds: [], focusedEventRound: 3 }), undefined);
  assert.equal(eventTarget({ selectedRounds: [5, 3], focusedEventRound: null }), 3);
  assert.equal(eventTarget({ selectedRounds: [3, 5], focusedEventRound: 5 }), 5);
  assert.equal(ruleTarget(["a", " ", ""]), 1);
  assert.equal(ruleTarget(["a", "b", "c"]), 3);
  assert.equal(ruleTarget(Array<string>(8).fill("a")), undefined);
});

test("victory and defeat keep the book's markup and glyphs", () => {
  const text = fillScenarioTemplate(template, {
    name: "A",
    category: "clash",
    victory: "Gain 10~:gold:. _That player wins._",
    defeat: "*4--6 players:* All lose. #panic()",
  });
  assert.ok(text.includes("== Victory Conditions\n\n  Gain 10~:gold:. _That player wins._\n"));
  assert.ok(text.includes("== Defeat Conditions\n\n  *4--6 players:* All lose. \\#panic()\n"));
});

test("Sea and Subterranean never pass the count, however it changes", () => {
  const typed = { sea: "2", subterranean: "3" };
  assert.deepEqual(terrainNumbers(typed, 5), { sea: 2, subterranean: 3 });
  // A lower count takes from both; the fields show what is left.
  for (let total = 0; total <= 5; total++) {
    const { sea, subterranean } = terrainNumbers(typed, total);
    assert.ok(sea + subterranean <= total, `${total}`);
    assert.equal(terrainText(typed, "sea", total, ""), String(sea));
    assert.equal(terrainText(typed, "subterranean", total, ""), String(subterranean));
  }
});

test("a Sea or Subterranean number the count has no room for raises it, up to its maximum", () => {
  const limits = { total: 3, max: 6, unit: "" } as const;
  assert.deepEqual(withTerrain({}, "sea", "2", limits), { typed: { sea: "2", subterranean: "" } });
  const typed = { sea: "2", subterranean: "1" };
  assert.deepEqual(withTerrain(typed, "sea", "3", limits), { typed: { sea: "3", subterranean: "1" }, count: "4" });
  assert.deepEqual(withTerrain(typed, "sea", "9", limits), { typed: { sea: "5", subterranean: "1" }, count: "6" });
  assert.deepEqual(withTerrain({}, "sea", "1", { ...limits, total: 0 })?.count, "1");
  assert.deepEqual(withTerrain({}, "sea", "P", { total: 0, max: 6, unit: "P" })?.count, "P");
  // Text that is no number changes nothing, an emptied field is a 0.
  assert.equal(withTerrain(typed, "sea", "x", limits), null);
  assert.deepEqual(withTerrain(typed, "sea", "", limits), { typed: { sea: "", subterranean: "1" } });
});

test("the terrain fields count in multiples of the players when their count does", () => {
  const typed = { sea: "2P" };
  assert.equal(terrainText(typed, "sea", 3, "P"), "2P");
  assert.equal(terrainText(typed, "sea", 1, "P"), "P");
  assert.equal(stepperText(0, "P"), "0");
  assert.equal(stepped("P", -1, 0, 3, "P"), "0");
  assert.equal(terrainText(retiledTerrains(typed, "fixed"), "sea", 3, ""), "2");
  assert.equal(terrainText(retiledTerrains({ sea: "2" }, "perplayer"), "sea", 3, "P"), "2P");
});

test("terrains are answered for the Near and Center counts alone, and not at all when there are none", () => {
  const typed = { near: { sea: "P" }, center: { subterranean: "2" } };
  assert.deepEqual(terrainsIn(typed, { near: { perPlayer: 2 }, center: 3 }), {
    near: { sea: 1, subterranean: 0 },
    center: { sea: 0, subterranean: 2 },
  });
  assert.equal(terrainsIn({ near: { subterranean: "0" } }, { near: 3 }), undefined);
  // The game has no such Tiles, so a number kept for them is ignored.
  assert.equal(terrainsIn({ far: { subterranean: "2" }, starting: { sea: "1" } }, { far: 3, starting: 2 }), undefined);
});
