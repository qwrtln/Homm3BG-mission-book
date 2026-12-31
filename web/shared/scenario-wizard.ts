// Turns the start wizard's answers into a scenario's .typ source, filled into
// its language's wizard.typ. Every Typst rule the wizard needs lives here, free
// of the DOM, so the wizard's panes only collect plain answers and a template
// edit that moves a placeholder fails a tier 1 test instead of a build.

import { withScenarioTitle } from "./build-plan.ts";
import { type Language, scenarioLanguage } from "./languages.ts";
import { DRAFT_CATEGORIES, withScenarioKind } from "./scenario-name.ts";
import {
  SCENARIO_TEXT,
  type ScenarioText,
  type TemplateAnchors,
  type TileKind,
  type TileTerrains,
} from "./scenario-text/index.ts";
import { escapeMarkup, headerArgument, withHeaderArgument } from "./typst-source.ts";

/** One value per resource. null means the contributor left it unset. */
export interface ResourceValues {
  gold: number | null;
  building_materials: number | null;
  valuables: number | null;
}

/**
 * How many Map Tiles of a kind are Sea and Subterranean ones, in the unit of
 * the kind's count and never more than it. A kind left out has none.
 */
export type KindTerrains = Partial<Record<TileKind, TileTerrains>>;

export interface TilePool {
  /** random Far (II--III) Map Tiles each player takes */
  far: number;
  /** random Near (IV--V) Map Tiles each player takes */
  near: number;
  terrains?: KindTerrains;
}

/**
 * A Map Setup count: a fixed number of Map Tiles, or a multiple of the player
 * count. `{perPlayer: 1}` writes P, `{perPlayer: 2}` writes 2P, up to
 * MAX_PER_PLAYER.
 */
export type TileCount = number | { perPlayer: number };

export interface MapSetup {
  /** Starting (I) Map Tiles */
  starting: TileCount;
  /** Far (II--III) Map Tiles */
  far: TileCount;
  /** Near (IV--V) Map Tiles */
  near: TileCount;
  /** Center (VI--VII) Map Tiles */
  center: TileCount;
  terrains?: KindTerrains;
}

/**
 * One map image, and the player counts its layout is for. No counts means
 * the layout serves every player count.
 */
export interface MapImage {
  /** repository path under assets/maps/ */
  path: string;
  counts: number[];
}

export interface TimedEvent {
  /** the Round the events happen in */
  round: number;
  /** one event per line */
  text: string;
}

/**
 * Everything the wizard asked. An absent field means its pane was skipped,
 * and that part of the template stays as it is. A null, or an empty value,
 * takes one of the OPTIONAL_PARTS out.
 */
export interface WizardAnswers {
  /** the scenario's title, already valid per validateScenarioName */
  name: string;
  /** one of WIZARD_CATEGORIES */
  category: string;
  author?: string;
  /** repository path under assets/images/ */
  headerImage?: string;
  /** flavor text; line breaks collapse to spaces */
  lore?: string;
  /** Scenario Length */
  rounds?: number;
  playerCounts?: number[];
  income?: ResourceValues;
  resources?: ResourceValues;
  /** one Unit line per text line; Typst markup kept */
  startingUnits?: string;
  /** keys of BUILDINGS */
  buildings?: string[];
  tilePool?: TilePool | null;
  /** a per-player count writes kP and explains P in the intro line */
  mapSetup?: MapSetup;
  victory?: string;
  defeat?: string | null;
  timedEvents?: TimedEvent[] | null;
  /** one Additional Rule each; Typst markup kept */
  rules?: string[] | null;
  /** one captioned block each, in order */
  maps?: MapImage[];
}

/** The parts a scenario need not have. */
export const OPTIONAL_PARTS = ["tilePool", "defeat", "timedEvents", "rules"] as const;

/**
 * The categories the wizard offers. A campaign's template differs, so
 * campaign authors start from the blank template or a copy.
 */
export const WIZARD_CATEGORIES: readonly string[] = Object.freeze(
  DRAFT_CATEGORIES.filter((category) => category !== "campaigns"),
);

/** The largest multiple of the player count a Map Setup count can be. */
export const MAX_PER_PLAYER = 6;

function track(from: number, to: number, step: number): readonly number[] {
  const values: number[] = [];
  for (let n = from; n <= to; n += step) values.push(n);
  return Object.freeze(values);
}

/** The values the board's income track holds, per resource. */
export const INCOME_TRACK: Readonly<Record<"gold" | "building_materials" | "valuables", readonly number[]>> =
  Object.freeze({
    gold: track(10, 45, 5),
    building_materials: track(0, 14, 2),
    valuables: track(0, 7, 1),
  });

export interface Building {
  /** what WizardAnswers.buildings holds */
  key: keyof ScenarioText["buildings"];
  /** the name the wizard shows */
  label: string;
  /** the assets/glyphs basename the wizard shows */
  glyph: string;
  /** the glyph's -yellow variant for the dark theme, or null when it has none */
  darkGlyph: string | null;
}

/**
 * The Town Buildings the wizard offers, in the order the line writes them.
 * What the line says for each is in ScenarioText.buildings. Only a Dwelling or
 * a faction building carries its glyph in the book, joined to its name by a
 * hard space so a line break never parts them. A Dwelling star keeps the
 * default 10 points; a faction building glyph is drawn at 12.
 */
export const BUILDINGS: readonly Building[] = Object.freeze(
  (
    [
      {
        key: "bronze",
        label: "Bronze Dwelling",
        glyph: "bronze",
        darkGlyph: null,
      },
      {
        key: "silver",
        label: "Silver Dwelling",
        glyph: "silver",
        darkGlyph: null,
      },
      {
        key: "golden",
        label: "Golden Dwelling",
        glyph: "golden",
        darkGlyph: null,
      },
      {
        key: "city_hall",
        label: "City Hall",
        glyph: "building_city_hall",
        darkGlyph: "building_city_hall-yellow",
      },
      {
        key: "citadel",
        label: "Citadel",
        glyph: "building_citadel",
        darkGlyph: "building_citadel-yellow",
      },
      {
        key: "mage_guild",
        label: "Mage Guild",
        glyph: "building_mage_guild",
        darkGlyph: "building_mage_guild-yellow",
      },
      {
        key: "building_special_tent",
        label: "Faction-specific Building",
        glyph: "building_special_tent",
        darkGlyph: "building_special_tent-yellow",
      },
      {
        key: "building_special_gears",
        label: "Faction-specific Building",
        glyph: "building_special_gears",
        darkGlyph: "building_special_gears-yellow",
      },
    ] satisfies Building[]
  ).map((building) => Object.freeze(building)),
);

/** Thrown when the template no longer holds a placeholder the answers need. */
export class TemplateAnchorError extends Error {
  field: string;
  anchor: string;

  /**
   * @param field the answer that needed the anchor
   * @param anchor the text looked for
   */
  constructor(field: string, anchor: string) {
    super(`The template has no placeholder for "${field}": expected ${JSON.stringify(anchor)}.`);
    this.name = "TemplateAnchorError";
    this.field = field;
    this.anchor = anchor;
  }
}

// --- escaping -----------------------------------------------------------------

/**
 * Makes plain text safe to place in a .typ file.
 *
 * Full mode escapes every sign Typst reads, for fields that hold prose only.
 * Keep-markup mode leaves `*bold*`, `_italic_`, `:glyph:` names and `\`
 * escapes as typed, escapes the signs that would start code or a label, and
 * escapes a `*` or `_` left without its partner, which would stop the build.
 * The book's `#plain("2nd")`, which the phrasebook offers, stays a command.
 * It also joins a number to the glyph after it with `~`, as the book writes it.
 *
 * @param text what the contributor typed
 */
export function escapeTypst(text: string, mode: "full" | "keep-markup"): string {
  if (mode === "full") return escapeMarkup(text);
  let out = text
    .replace(/\\.|#plain\("[\p{L}\p{N}]*"\)|[#$<>@`[\]]/gu, (match) => (match.length > 1 ? match : `\\${match}`))
    .replace(/(?<!:)\/(?=[/*](?!\s|$))/g, "\\/")
    // And `*/` would end a comment that never began.
    .replace(/(?<=\*)\//g, "\\/")
    .replace(/(\d) (?=:[a-z][a-z0-9_-]*:)/g, "$1~")
    .replace(/(?<!\\)\\$/, "\\\\");
  for (const sign of ["*", "_"]) {
    // Inside a word, or a glyph's name, neither sign opens or closes anything.
    const loose = new RegExp(`(?<!\\\\)[${sign}](?![\\p{L}\\p{N}])|(?<![\\\\\\p{L}\\p{N}])[${sign}]`, "gu");
    if ((out.match(loose)?.length ?? 0) % 2) out = out.replace(loose, `\\${sign}`);
  }
  return out;
}

// --- formatting ---------------------------------------------------------------

/** @returns the player counts in order, each once */
function sortedCounts(counts: readonly number[]): number[] {
  return [...new Set(counts)].sort((a, b) => a - b);
}

/**
 * The Player Count line's value: "2", "2--4", "2 or 3", "1, 2 or 4".
 * Duplicates are dropped; a run of three or more counts becomes a range.
 *
 * @returns "" for no counts
 */
export function formatPlayerCount(counts: number[], language: Language | ScenarioText = "en"): string {
  const text = typeof language === "string" ? SCENARIO_TEXT[language] : language;
  const sorted = sortedCounts(counts);
  const items: string[] = [];
  let start = 0;
  while (start < sorted.length) {
    let end = start;
    while (end + 1 < sorted.length && sorted[end + 1] === sorted[end] + 1) end++;
    if (end - start >= 2) items.push(`${sorted[start]}--${sorted[end]}`);
    else for (let k = start; k <= end; k++) items.push(`${sorted[k]}`);
    start = end + 1;
  }
  return items.length <= 1 ? items.join("") : text.either(items);
}

/** @returns the trimmed lines that hold anything */
function nonEmptyLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Paragraphs stay apart; the lines inside one join with a space.
 * @returns one string per paragraph */
function paragraphs(text: string): string[] {
  return text
    .split(/\r?\n[ \t]*\r?\n/)
    .map((paragraph) => nonEmptyLines(paragraph).join(" "))
    .filter(Boolean);
}

/** @returns escaped paragraphs separated by a blank line */
function prose(text: string, mode: "full" | "keep-markup"): string {
  return paragraphs(text)
    .map((paragraph) => escapeTypst(paragraph, mode))
    .join("\n\n  ");
}

/** @returns whether the count asks for any Map Tile */
function usesTiles(count: TileCount): boolean {
  return typeof count === "object" ? count.perPlayer > 0 : count > 0;
}

/** @returns whether the contributor set any of the three */
function anySet(values: ResourceValues | undefined): boolean {
  return values !== undefined && Object.values(values).some((value) => typeof value === "number");
}

/**
 * @param unset what an unset value writes
 * @param none the word for an empty line
 * @param skipZero leave a 0 out, as Starting Resources do; the line reads
 *   None when every value is 0. Income keeps its 0s: each is a position on
 *   its track.
 */
function resourceLine(values: ResourceValues, unset: ResourceValues, none: string, skipZero = false): string {
  const keys: ("gold" | "building_materials" | "valuables")[] = ["gold", "building_materials", "valuables"];
  const parts = keys
    .map((key) => ({ key, value: typeof values[key] === "number" ? (values[key] as number) : unset[key] }))
    .filter(({ value }) => !skipZero || value !== 0)
    .map(({ key, value }) => `${value}~:${key}:`);
  return parts.length ? parts.join(", ") : none;
}

/** @returns the path as the book names it from `dir`, e.g. "images/foo.png" under assets/ */
function relativeTo(path: string, under: string, dir: string): string {
  if (!path.startsWith(`${under}/`)) throw new Error(`"${path}" is not under ${under}/.`);
  return path.slice(dir.length + 1);
}

// --- the template's placeholders ----------------------------------------------

/**
 * Replaces the first occurrence of `anchor`. Plain slicing, so a `$` in the
 * replacement is never read as a pattern.
 */
function replaceAnchor(text: string, field: string, anchor: string, replacement: string): string {
  const at = text.indexOf(anchor);
  if (at < 0) throw new TemplateAnchorError(field, anchor);
  return text.slice(0, at) + replacement + text.slice(at + anchor.length);
}

/** @returns a list, one item per line, indented as the template's body; an item's later lines follow it */
function itemize(items: string[]): string {
  return items.map((item) => `  - ${item.replaceAll("\n\n  ", "\n\n    ")}`).join("\n");
}

/**
 * Fills a wizard.typ template with the wizard's answers, in the language the
 * template names. Each answered field replaces its placeholder; a skipped one
 * leaves the template text as it was, or takes it out (see WizardAnswers). The title and the category's kind
 * are always set.
 *
 * @param template the text of a language's wizard.typ
 * @returns the scenario's .typ source
 * @throws {TemplateAnchorError} when a placeholder an answer needs is missing
 */
export function fillScenarioTemplate(template: string, answers: WizardAnswers): string {
  if (!WIZARD_CATEGORIES.includes(answers.category)) {
    throw new Error(`The wizard cannot start a scenario in "${answers.category}".`);
  }
  if (!headerArgument(template, "image")) throw new TemplateAnchorError("name", "#scenario(…, image: …)");

  const words = SCENARIO_TEXT[scenarioLanguage(template)];
  const { anchors, labels, headings } = words;
  let text = template;
  const fill = (field: keyof TemplateAnchors, replacement: string) => {
    text = replaceAnchor(text, field, anchors[field], replacement);
  };

  /** Takes a part out with the blank line before it. */
  const drop = (field: keyof TemplateAnchors, part: string = anchors[field]) => {
    text = replaceAnchor(text, field, `\n\n  ${part}`, "");
  };

  if (answers.headerImage) {
    text = withHeaderArgument(text, "image", relativeTo(answers.headerImage, "assets/images", "assets"));
  }

  const author = answers.author?.trim();
  if (author) fill("author", `${labels.author} ${escapeTypst(author, "full")}`);

  const lore = nonEmptyLines(answers.lore ?? "").join(" ");
  if (lore) fill("lore", `_${escapeTypst(lore, "full")}_`);

  if (typeof answers.rounds === "number") fill("rounds", words.rounds(answers.rounds));

  const playerCount = formatPlayerCount(answers.playerCounts ?? [], words);
  if (playerCount) fill("playerCounts", `${labels.playerCount} ${playerCount}`);

  if (answers.resources && anySet(answers.resources)) {
    const zero: ResourceValues = { gold: 0, building_materials: 0, valuables: 0 };
    fill("resources", `${labels.resources} ${resourceLine(answers.resources, zero, words.none, true)}`);
  }
  if (answers.income && anySet(answers.income)) {
    const minimum: ResourceValues = {
      gold: INCOME_TRACK.gold[0],
      building_materials: INCOME_TRACK.building_materials[0],
      valuables: INCOME_TRACK.valuables[0],
    };
    fill("income", `${labels.income} ${resourceLine(answers.income, minimum, words.none)}`);
  }

  const units = nonEmptyLines(answers.startingUnits ?? "").map((line) => escapeTypst(line, "keep-markup"));
  if (units.length) fill("startingUnits", `${labels.startingUnits}\n${itemize(units)}`);

  if (answers.buildings) {
    const chosen = BUILDINGS.filter((building) => answers.buildings?.includes(building.key));
    const list = chosen.length ? chosen.map((building) => words.buildings[building.key]).join(", ") : words.none;
    fill("buildings", `${labels.buildings} ${list}`);
  }

  if (answers.tilePool === null) {
    drop("tilePool");
  } else if (answers.tilePool) {
    const { far, near, terrains } = answers.tilePool;
    if (far > 0 || near > 0) fill("tilePool", `${labels.tilePool} ${words.tilePool(far, near, terrains)}`);
  }

  if (answers.mapSetup) {
    const { starting, far, near, center, terrains } = answers.mapSetup;
    const counts: [TileCount, TileKind][] = [
      [starting, "starting"],
      [far, "far"],
      [near, "near"],
      [center, "center"],
    ];
    const used = counts.filter(([count]) => usesTiles(count));
    if (used.length) {
      const intro = words.mapSetupIntro(used.some(([count]) => typeof count === "object"));
      const items = used.map(([count, kind]) => words.tiles(count, kind, terrains?.[kind]));
      fill("mapSetup", `${intro}\n${itemize(items)}`);
    }
  }

  const victory = prose(answers.victory ?? "", "keep-markup");
  if (victory) fill("victory", `== ${headings.victory}\n\n  ${victory}`);

  const defeat = prose(answers.defeat ?? "", "keep-markup");
  if (defeat) fill("defeat", `== ${headings.defeat}\n\n  ${defeat}`);
  else if (answers.defeat !== undefined) drop("defeat");

  const events = [...(answers.timedEvents ?? [])]
    .sort((a, b) => a.round - b.round)
    .map((event) => ({
      round: event.round,
      lines: nonEmptyLines(event.text).map((line) => escapeTypst(line, "keep-markup")),
    }))
    .filter((event) => event.lines.length);
  if (events.length) {
    const blocks = events.map((event) => `${words.eventHeading(event.round)}\n${itemize(event.lines)}`);
    fill("timedEvents", blocks.join("\n\n  "));
  } else if (answers.timedEvents !== undefined) {
    drop("timedEvents", `== ${headings.events}\n\n  ${anchors.timedEvents}`);
  }

  const rules = (answers.rules ?? []).map((rule) => prose(rule, "keep-markup")).filter(Boolean);
  if (rules.length) fill("rules", `== ${headings.rules}\n\n${itemize(rules)}`);
  else if (answers.rules !== undefined) drop("rules");

  if (answers.maps?.length) {
    const blocks = answers.maps.map((map) =>
      [
        // Pinned, so that it can be dragged on the PDF, and on a page of its own, so that it covers no text.
        "#pagebreak()",
        `#map("${relativeTo(map.path, "assets/maps", "assets/maps")}", width: 12.6cm, at: (10.5cm, 14cm), caption: [${words.mapCaption(sortedCounts(map.counts))}])`,
      ].join("\n"),
    );
    fill("maps", blocks.join("\n\n"));
  }

  return withScenarioKind(withScenarioTitle(text, answers.name.trim()), answers.category);
}
