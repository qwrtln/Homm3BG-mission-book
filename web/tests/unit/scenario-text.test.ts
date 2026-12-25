// The book's wording in every language, and the templates the wizard fills.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { LANGUAGE_CODES, type Language, scenarioLanguage } from "../../shared/languages.ts";
import { SCENARIO_TEXT, type ScenarioText, type TemplateName, templatePath } from "../../shared/scenario-text/index.ts";
import { readRepoFile, repoRoot } from "../helpers/repo.ts";

const TEMPLATES: readonly TemplateName[] = ["default", "campaign", "wizard"];
const TRANSLATIONS = LANGUAGE_CODES.filter((code) => code !== "en");

const headingCount = (source: string): number => source.match(/^\s*== /gm)?.length ?? 0;

/** Every text a language can write, one by name. */
function samples(text: ScenarioText): Record<string, string> {
  const { anchors, labels, headings, buildings, eventChips, ruleChips } = text;
  const out: Record<string, string> = {};
  for (const [group, values] of Object.entries({ kinds: text.kinds, anchors, labels, headings, buildings })) {
    for (const [key, value] of Object.entries(values)) out[`${group}.${key}`] = value;
  }
  eventChips.forEach((chip, i) => {
    out[`eventChips.${i}`] = chip;
  });
  ruleChips.forEach((chip, i) => {
    out[`ruleChips.${i}`] = chip;
  });
  return {
    ...out,
    none: text.none,
    untitled: text.untitled,
    defaultUnits: text.defaultUnits,
    rounds: text.rounds(12),
    either: text.either(["2", "3"]),
    tilePool: text.tilePool(1, 2),
    mapSetupIntro: text.mapSetupIntro(true),
    tiles: text.tiles(2, "far"),
    perPlayerTiles: text.tiles({ perPlayer: 2 }, "near"),
    eventHeading: text.eventHeading(2),
    mapCaption: text.mapCaption([2, 3]),
    plainCaption: text.mapCaption([]),
  };
}

for (const language of LANGUAGE_CODES) {
  const text = SCENARIO_TEXT[language];

  test(`${language}: the three templates exist, name the language and keep the headings`, () => {
    for (const name of TEMPLATES) {
      const path = templatePath(name, language);
      assert.ok(existsSync(join(repoRoot, path)), `${path} is missing`);
      const source = readRepoFile(path);
      assert.equal(scenarioLanguage(source), language, path);
      assert.equal(headingCount(source), headingCount(readRepoFile(templatePath(name, "en"))), path);
      assert.ok(source.includes("<your-scenario>"), path);
    }
    for (const name of ["default", "wizard"] as const) {
      assert.ok(readRepoFile(templatePath(name, language)).includes(`type: [${text.kinds.coops}]`), name);
    }
  });

  test(`${language}: the wizard template holds each anchor once`, () => {
    const wizard = readRepoFile(templatePath("wizard", language));
    for (const [key, anchor] of Object.entries(text.anchors)) {
      assert.equal(wizard.split(anchor).length - 1, 1, `${key}: ${anchor}`);
    }
  });

  test(`${language}: labels and headings stand in their anchors`, () => {
    for (const [key, label] of Object.entries(text.labels)) {
      const anchor =
        text.anchors[(key === "author" ? "author" : key === "playerCount" ? "playerCounts" : key) as "author"];
      assert.ok(anchor.startsWith(label), `${key}: ${label}`);
    }
    // Timed Events are anchored on their first Round label, under the heading.
    const wizard = readRepoFile(templatePath("wizard", language));
    const above = wizard.slice(0, wizard.indexOf(text.anchors.timedEvents));
    assert.equal(
      above
        .match(/^\s*== .*$/gm)
        ?.at(-1)
        ?.trim(),
      `== ${text.headings.events}`,
    );
    for (const [key, heading] of Object.entries(text.headings)) {
      if (key === "events") continue;
      assert.ok(text.anchors[key as "victory"].startsWith(`== ${heading}\n`), `${key}: ${heading}`);
    }
  });
}

test("no translation keeps an English text", () => {
  const english = samples(SCENARIO_TEXT.en);
  for (const language of TRANSLATIONS) {
    for (const [key, value] of Object.entries(samples(SCENARIO_TEXT[language]))) {
      assert.notEqual(value, english[key], `${language}: ${key}`);
    }
  }
});

// The nouns that change with the count, at 1, 2, 5, 12 and 22.
const PLURALS: Partial<Record<Language, { rounds: string[]; far: string[] }>> = {
  pl: {
    rounds: ["1 Runda", "2 Rundy", "5 Rund", "12 Rund", "22 Rundy"],
    far: ["Daleki Kafelek", "Dalekie Kafelki", "Dalekich Kafelków", "Dalekich Kafelków", "Dalekie Kafelki"],
  },
  cs: {
    rounds: ["1 Kolo", "2 Kola", "5 Kol", "12 Kol", "22 Kol"],
    far: ["Vzdálený Dílek", "Vzdálené Dílky", "Vzdálených Dílků", "Vzdálených Dílků", "Vzdálených Dílků"],
  },
  ru: {
    rounds: ["1 раунд", "2 раунда", "5 раундов", "12 раундов", "22 раунда"],
    far: ["Дальний фрагмент", "Дальних фрагмента", "Дальних фрагментов", "Дальних фрагментов", "Дальних фрагмента"],
  },
};

for (const [language, expected] of Object.entries(PLURALS)) {
  test(`${language}: plural forms follow the count`, () => {
    const text = SCENARIO_TEXT[language as Language];
    [1, 2, 5, 12, 22].forEach((count, i) => {
      assert.equal(text.rounds(count), expected.rounds[i]);
      const [adjective, noun] = expected.far[i].split(" ");
      const tiles = text.tiles(count, "far");
      assert.match(tiles, new RegExp(`^${count} × ${adjective} \\(II--III\\) ${noun} `));
      assert.ok(
        text
          .tilePool(count, 0)
          .toLowerCase()
          .includes(tiles.slice(tiles.indexOf("×") + 2).toLowerCase()),
        tiles,
      );
    });
  });
}
