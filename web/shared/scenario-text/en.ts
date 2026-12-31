import { joinKinds, terrainSplit } from "./terrain.ts";
import type { ScenarioText, Terrain, TileAmount, TileKind, TileTerrains } from "./types.ts";

const TILES: Readonly<Record<TileKind, string>> = {
  starting: "Starting (I)",
  far: "Far (II--III)",
  near: "Near (IV--V)",
  center: "Center (VI--VII)",
};

/** @returns "1st", "2nd", "3rd", "4th", "11th", "21st" */
function ordinal(number: number): string {
  const suffix = number % 100 >= 11 && number % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][number % 10] ?? "th");
  return `${number}${suffix}`;
}

/** "2", or "2P" for a multiple of the player count. */
const amount = (count: TileAmount): string =>
  typeof count === "object" ? `${count.perPlayer === 1 ? "" : count.perPlayer}P` : `${count}`;

const TERRAINS: Readonly<Record<Terrain, string>> = { sea: "Sea", subterranean: "Subterranean" };

/** The Map Tiles of a count, without the number, and how many of them are Sea or Subterranean. */
function tilesOf(count: TileAmount, kind: TileKind, terrains?: TileTerrains): string {
  const { whole, parts } = terrainSplit(count, terrains);
  const tiles = `${TILES[kind]} Map Tile${count === 1 ? "" : "s"}`;
  if (whole) return `${TERRAINS[whole]} ${tiles}`;
  const ofWhich = parts.map((part, i) => {
    const number = part.count === 1 ? "one" : amount(part.count);
    return `${number}${i ? "" : " of which must be"} ${TERRAINS[part.terrain]}`;
  });
  return ofWhich.length ? `${tiles}, ${ofWhich.join(" and ")}` : tiles;
}

export const en: ScenarioText = {
  kinds: { clash: "Clash Scenario", coops: "Cooperative Scenario", alliances: "Alliance Scenario" },
  anchors: {
    author: "*Author:* ...",
    lore: "_... 1--2 two paragraphs to set the story ..._",
    rounds: "... Rounds",
    playerCounts: "*Player Count:* ...",
    resources: "*Starting Resources:* X~:gold:, Y~:building_materials:, Z~:valuables:",
    income: "*Starting Income:* A~:gold:, B~:building_materials:, C~:valuables:",
    startingUnits: [
      "*Starting Units:*",
      '  - A "Few" :bronze: ...',
      '  - A "Pack" of :silver: ...',
      "  - :golden:",
      "  - :azure:",
    ].join("\n"),
    buildings: "*Town Buildings:* :bronze: Dwelling ...",
    tilePool: "*Map Tile Pool:* Each player takes X [random] Near/Far Map (A--B) Tiles ...",
    mapSetup: [
      "Take the following Map Tiles and arrange them as shown in the Scenario map layout:",
      "  - W × Starting (I) Map Tile",
      "  - X × Far (II--III) Map Tile",
      "  - Y × Near (IV--V) Map Tile",
      "  - Z × Center (VI--VII) Map Tile",
    ].join("\n"),
    victory: "== Victory Conditions\n\n  ...",
    defeat: "== Defeat Conditions\n\n  ...",
    timedEvents: "*2nd Round:*\n  - ...\n  - ...",
    rules: "== Additional Rules\n\n  - ...",
    maps: '// Name your map in assets/maps/ and remove the // signs:\n// #map("your_map.png", width: 12.6cm)',
  },
  labels: {
    author: "*Author:*",
    playerCount: "*Player Count:*",
    resources: "*Starting Resources:*",
    income: "*Starting Income:*",
    startingUnits: "*Starting Units:*",
    buildings: "*Town Buildings:*",
    tilePool: "*Map Tile Pool:*",
  },
  headings: {
    victory: "Victory Conditions",
    defeat: "Defeat Conditions",
    events: "Timed Events",
    rules: "Additional Rules",
  },
  none: "None",
  untitled: "Untitled Scenario",
  buildings: {
    bronze: ":bronze:~Dwelling",
    silver: ":silver:~Dwelling",
    golden: ":golden:~Dwelling",
    city_hall: "City Hall",
    citadel: "Citadel",
    mage_guild: "Mage Guild",
    building_special_tent: ":building_special_tent-12:~Building",
    building_special_gears: ":building_special_gears-12:~Building",
  },
  defaultUnits: ['A "Pack" of the cheapest :bronze: Units', 'A "Few" of the most expensive :bronze: Units'].join("\n"),
  eventChips: [
    "Remove all Black Cubes from the map.",
    "All Heroes gain +1~:movement:.",
    "Each player may Search (2) :artifact:.",
  ],
  ruleChips: [
    "Level VII Neutral Combats cannot be skipped.",
    "You cannot recruit a Secondary Hero.",
    "*Obelisk:* Roll 1~:resource: or :treasure:.",
  ],
  rounds: (count) => `${count} Rounds`,
  either: (items) => `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`,
  tilePool: (far, near, terrains) => {
    const parts: string[] = [];
    if (far > 0) parts.push(`${far} random ${tilesOf(far, "far", terrains?.far)}`);
    if (near > 0) parts.push(`${near} random ${tilesOf(near, "near", terrains?.near)}`);
    return `Each player takes ${joinKinds(parts, "and")}`;
  },
  mapSetupIntro: (perPlayer) =>
    `Take the following Map Tiles and arrange them as shown in the Scenario map layout${perPlayer ? " (P stands for the number of players)" : ""}:`,
  tiles: (count, kind, terrains) => `${amount(count)} × ${tilesOf(count, kind, terrains)}`,
  eventHeading: (round) => `*${ordinal(round)} Round:*`,
  mapCaption: (counts) => (counts.length ? `${counts.join("/")}-PLAYER SCENARIO` : "SCENARIO MAP LAYOUT"),
};
