// What the book's wording is in one language: the kinds a header names, the
// placeholders of templates/, and the sentences the start wizard writes.

/** The Map Tile kinds, in the order Map Setup lists them. */
export type TileKind = "starting" | "far" | "near" | "center";

/** A Map Setup count: a fixed number, or a multiple of the player count P. */
export type TileAmount = number | { perPlayer: number };

/** The terrains whose Map Tiles have a back of their own. */
export type Terrain = "sea" | "subterranean";

/** How many of a count's Map Tiles are of each terrain, in the unit of the count. */
export type TileTerrains = Readonly<Partial<Record<Terrain, number>>>;

/**
 * The text of the wizard template that each answer replaces, exactly as that
 * language's wizard.typ holds it.
 */
export interface TemplateAnchors {
  author: string;
  lore: string;
  rounds: string;
  playerCounts: string;
  resources: string;
  income: string;
  startingUnits: string;
  buildings: string;
  tilePool: string;
  mapSetup: string;
  victory: string;
  defeat: string;
  timedEvents: string;
  rules: string;
  maps: string;
}

export interface ScenarioText {
  /** The header's type, for each category with one fixed kind. */
  kinds: Readonly<Record<"clash" | "coops" | "alliances", string>>;
  anchors: Readonly<TemplateAnchors>;
  /** The bold label that starts a line, such as "*Author:*". */
  labels: Readonly<
    Record<"author" | "playerCount" | "resources" | "income" | "startingUnits" | "buildings" | "tilePool", string>
  >;
  /** The == headings of the sections the wizard writes into, without the signs. */
  headings: Readonly<Record<"victory" | "defeat" | "events" | "rules", string>>;
  /** The word for an empty list of Town Buildings or Resources. */
  none: string;
  /** The name of a wizard run without one. */
  untitled: string;
  /** What Town Buildings writes for each BUILDINGS key. */
  buildings: Readonly<
    Record<
      | "bronze"
      | "silver"
      | "golden"
      | "city_hall"
      | "citadel"
      | "mage_guild"
      | "building_special_tent"
      | "building_special_gears",
      string
    >
  >;
  /** The prefilled Starting Units, one per line. */
  defaultUnits: string;
  /** Three Timed Events offered as chips. */
  eventChips: readonly string[];
  /** Three Additional Rules offered as chips. */
  ruleChips: readonly string[];
  /** Scenario Length: "12 Rounds". */
  rounds: (count: number) => string;
  /** Joins the last two player counts: "2 or 3", "1, 2 or 4". `items` has two or more. */
  either: (items: readonly string[]) => string;
  /** The Map Tile Pool after its label. At least one count is above 0. */
  tilePool: (far: number, near: number, terrains?: Readonly<Partial<Record<TileKind, TileTerrains>>>) => string;
  /** The line above the Map Setup list; with `perPlayer` it explains P. */
  mapSetupIntro: (perPlayer: boolean) => string;
  /** One Map Setup item: "2 × Far (II--III) Map Tiles", "2P × ...", and how many are Sea or Subterranean. */
  tiles: (count: TileAmount, kind: TileKind, terrains?: TileTerrains) => string;
  /** A Timed Events label: "*2nd Round:*". */
  eventHeading: (round: number) => string;
  /** The caption under a map; sorted counts, none for a map that serves all. */
  mapCaption: (counts: readonly number[]) => string;
}
