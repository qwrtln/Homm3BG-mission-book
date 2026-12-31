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
    // For whoever starts from a blank template: only the wizard's output drops an unanswered section.
    for (const heading of [text.headings.defeat, text.headings.events, text.headings.rules]) {
      for (const name of TEMPLATES) {
        assert.ok(
          readRepoFile(templatePath(name, language)).includes(`\n  == ${heading}\n\n  `),
          `${name}: ${heading}`,
        );
      }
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

// 3 Tiles with one, 2 and 3 Subterranean, 8 with 5 of them, and both terrains at once.
const TERRAINS: Record<Language, string[]> = {
  en: [
    "3 × Near (IV--V) Map Tiles, one of which must be Subterranean",
    "3 × Near (IV--V) Map Tiles, 2 of which must be Subterranean",
    "3 × Subterranean Near (IV--V) Map Tiles",
    "8 × Near (IV--V) Map Tiles, one of which must be Sea and 5 Subterranean",
    "2P × Near (IV--V) Map Tiles, P of which must be Sea",
    "1 × Sea Center (VI--VII) Map Tile",
    "Each player takes 1 random Far (II--III) Map Tile and 3 random Near (IV--V) Map Tiles, 2 of which must be Subterranean",
  ],
  pl: [
    "3 × Bliskie (IV--V) Kafelki Mapy, z których jeden musi być Kafelkiem Podziemi",
    "3 × Bliskie (IV--V) Kafelki Mapy, z których 2 muszą być Kafelkami Podziemi",
    "3 × Bliskie (IV--V) Kafelki Podziemi",
    "8 × Bliskich (IV--V) Kafelków Mapy, z których jeden musi być Kafelkiem Morza, a 5 musi być Kafelkami Podziemi",
    "2G × Bliskich (IV--V) Kafelków Mapy, z których G musi być Kafelkami Morza",
    "1 × Centralny (VI--VII) Kafelek Morza",
    "Każdy gracz losuje 1 Daleki (II--III) Kafelek Mapy i 3 Bliskie (IV--V) Kafelki Mapy, z których 2 muszą być Kafelkami Podziemi",
  ],
  cs: [
    "3 × Blízké (IV--V) Dílky Mapy, z nichž jeden musí být Podzemní",
    "3 × Blízké (IV--V) Dílky Mapy, z nichž 2 musí být Podzemní",
    "3 × Blízké (IV--V) Podzemní Dílky Mapy",
    "8 × Blízkých (IV--V) Dílků Mapy, z nichž jeden musí být Mořský a 5 Podzemních",
    "2H × Blízkých (IV--V) Dílků Mapy, z nichž H musí být Mořských",
    "1 × Středový (VI--VII) Mořský Dílek Mapy",
    "Každý hráč si vezme 1 náhodný Vzdálený (II--III) Dílek Mapy a 3 náhodné Blízké (IV--V) Dílky Mapy, z nichž 2 musí být Podzemní",
  ],
  fr: [
    "3 × Tuiles Proches (IV--V), dont une Tuile Souterrain",
    "3 × Tuiles Proches (IV--V), dont 2 Tuiles Souterrain",
    "3 × Tuiles Souterrain Proches (IV--V)",
    "8 × Tuiles Proches (IV--V), dont une Tuile Mer et 5 Tuiles Souterrain",
    "2J × Tuiles Proches (IV--V), dont J Tuiles Mer",
    "1 × Tuile Mer Centrale (VI--VII)",
    "Chaque Joueur prend au hasard 1 Tuile Lointaine (II--III) et 3 Tuiles Proches (IV--V), dont 2 Tuiles Souterrain",
  ],
  de: [
    "3 × Nahe Gebiete (IV--V), eines davon muss ein Untergrundgebiet sein",
    "3 × Nahe Gebiete (IV--V), 2 davon müssen Untergrundgebiete sein",
    "3 × Nahe Untergrundgebiete (IV--V)",
    "8 × Nahe Gebiete (IV--V), eines davon muss ein Meeresgebiet sein und 5 müssen Untergrundgebiete sein",
    "2F × Nahe Gebiete (IV--V), F davon müssen Meeresgebiete sein",
    "1 × Zentrales Meeresgebiet (VI--VII)",
    "Jeder Spieler erhält zufällig 1 Fernes Gebiet (II--III) und 3 Nahe Gebiete (IV--V), 2 davon müssen Untergrundgebiete sein",
  ],
  ru: [
    "3 × Ближних (IV--V) фрагмента карты, из которых один должен быть подземным",
    "3 × Ближних (IV--V) фрагмента карты, из которых 2 должны быть подземными",
    "3 × Ближних (IV--V) подземных фрагмента карты",
    "8 × Ближних (IV--V) фрагментов карты, из которых один должен быть морским, а 5 должны быть подземными",
    "2И × Ближних (IV--V) фрагментов карты, из которых И должны быть морскими",
    "1 × Центральный (VI--VII) морской фрагмент карты",
    "Каждый игрок берёт 1 случайный дальний (II--III) фрагмент карты и 3 случайных ближних (IV--V) фрагмента карты, из которых 2 должны быть подземными",
  ],
};

for (const language of LANGUAGE_CODES) {
  test(`${language}: Sea and Subterranean Map Tiles follow the count`, () => {
    const { tiles, tilePool } = SCENARIO_TEXT[language];
    assert.deepEqual(
      [
        tiles(3, "near", { subterranean: 1 }),
        tiles(3, "near", { subterranean: 2 }),
        tiles(3, "near", { subterranean: 3 }),
        tiles(8, "near", { sea: 1, subterranean: 5 }),
        tiles({ perPlayer: 2 }, "near", { sea: 1 }),
        tiles(1, "center", { sea: 1 }),
        tilePool(1, 3, { near: { subterranean: 2 } }),
      ],
      TERRAINS[language],
    );
    assert.equal(tiles(3, "near", { sea: 0, subterranean: 0 }), tiles(3, "near"));
    assert.equal(tilePool(3, 2, {}), tilePool(3, 2));
  });
}
