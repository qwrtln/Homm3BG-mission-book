import { joinKinds, terrainSplit } from "./terrain.ts";
import type { ScenarioText, Terrain, TileAmount, TileKind, TileTerrains } from "./types.ts";

type Forms = readonly [string, string];

const plural = (n: number, [one, many]: Forms): string => (n === 1 ? one : many);

const TILES: Readonly<Record<TileKind, Forms>> = {
  starting: ["Startgebiet (I)", "Startgebiete (I)"],
  far: ["Fernes Gebiet (II--III)", "Ferne Gebiete (II--III)"],
  near: ["Nahes Gebiet (IV--V)", "Nahe Gebiete (IV--V)"],
  center: ["Zentrales Gebiet (VI--VII)", "Zentrale Gebiete (VI--VII)"],
};

/** "2", or "2F" for a multiple of the player count. */
const amount = (count: TileAmount): string =>
  typeof count === "object" ? `${count.perPlayer === 1 ? "" : count.perPlayer}F` : `${count}`;

const TERRAINS: Readonly<Record<Terrain, string>> = { sea: "Meeresgebiet", subterranean: "Untergrundgebiet" };

/** The Map Tiles of a count, without the number, and how many of them are Sea or Subterranean. */
function tilesOf(count: TileAmount, kind: TileKind, terrains?: TileTerrains): string {
  const { whole, parts } = terrainSplit(count, terrains);
  const tiles = typeof count === "object" ? TILES[kind][1] : plural(count, TILES[kind]);
  if (whole) return tiles.replace("Gebiet", TERRAINS[whole]);
  const ofWhich = parts.map(({ terrain, count: n }, i) => {
    const davon = i ? "" : " davon";
    return n === 1
      ? `eines${davon} muss ein ${TERRAINS[terrain]} sein`
      : `${amount(n)}${davon} müssen ${TERRAINS[terrain]}e sein`;
  });
  return ofWhich.length ? `${tiles}, ${ofWhich.join(" und ")}` : tiles;
}

export const de: ScenarioText = {
  kinds: { clash: "Konfliktmodus", coops: "Kooperatives Szenario", alliances: "Allianzszenario" },
  anchors: {
    author: "*Autor:* ...",
    lore: "_... 1--2 zwei Absätze, die in die Geschichte einführen ..._",
    rounds: "... Runden",
    playerCounts: "*Fraktionsanzahl:* ...",
    resources: "*Startressourcen:* X~:gold:, Y~:building_materials:, Z~:valuables:",
    income: "*Starteinkommen:* A~:gold:, B~:building_materials:, C~:valuables:",
    startingUnits: [
      "*Starteinheiten:*",
      "  - Wenige :bronze: ...",
      "  - Rudel :silver: ...",
      "  - :golden:",
      "  - :azure:",
    ].join("\n"),
    buildings: "*Startgebäude:* :bronze:-Behausung ...",
    tilePool: "*Gebietsvorrat:* Jeder Spieler erhält X [zufällige] Nahe/Ferne Gebiete (A--B) ...",
    mapSetup: [
      "Nehmt die folgenden Gebiete und platziert sie wie in der Abbildung der Karte gezeigt:",
      "  - W × Startgebiet (I)",
      "  - X × Fernes Gebiet (II--III)",
      "  - Y × Nahes Gebiet (IV--V)",
      "  - Z × Zentrales Gebiet (VI--VII)",
    ].join("\n"),
    victory: "== Sieg\n\n  ...",
    defeat: "== Niederlage\n\n  ...",
    timedEvents: "*2. Runde:*\n  - ...\n  - ...",
    rules: "== Zusätzliche Regeln\n\n  - ...",
    maps: '// Benennt eure Karte in assets/maps/ und entfernt die Zeichen //:\n// #map("your_map.png", width: 12.6cm)',
  },
  labels: {
    author: "*Autor:*",
    playerCount: "*Fraktionsanzahl:*",
    resources: "*Startressourcen:*",
    income: "*Starteinkommen:*",
    startingUnits: "*Starteinheiten:*",
    buildings: "*Startgebäude:*",
    tilePool: "*Gebietsvorrat:*",
  },
  headings: { victory: "Sieg", defeat: "Niederlage", events: "Besondere Ereignisse", rules: "Zusätzliche Regeln" },
  none: "Keine",
  untitled: "Unbenanntes Szenario",
  buildings: {
    bronze: ":bronze:-Behausung",
    silver: ":silver:-Behausung",
    golden: ":golden:-Behausung",
    city_hall: "Rathaus",
    citadel: "Zitadelle",
    mage_guild: "Magiergilde",
    building_special_tent: ":building_special_tent-12:-Gebäude",
    building_special_gears: ":building_special_gears-12:-Gebäude",
  },
  defaultUnits: ["Ein Rudel der günstigsten :bronze:-Einheiten", "Wenige der teuersten :bronze:-Einheiten"].join("\n"),
  eventChips: [
    "Entfernt alle Statusmarker von der Karte.",
    "Alle Helden erhalten +1~:movement:.",
    "Jeder Spieler darf :artifact: (2) durchsuchen.",
  ],
  ruleChips: [
    "Kämpfe gegen neutrale Einheiten der Stufe VII können nicht übersprungen werden.",
    "Ihr könnt keinen Nebenhelden rekrutieren.",
    "*Obelisk:* Würfelt 1~:resource: oder :treasure:.",
  ],
  rounds: (count) => `${count} ${plural(count, ["Runde", "Runden"])}`,
  either: (items) => `${items.slice(0, -1).join(", ")} oder ${items[items.length - 1]}`,
  tilePool: (far, near, terrains) => {
    const parts: string[] = [];
    if (far > 0) parts.push(`${far} ${tilesOf(far, "far", terrains?.far)}`);
    if (near > 0) parts.push(`${near} ${tilesOf(near, "near", terrains?.near)}`);
    return `Jeder Spieler erhält zufällig ${joinKinds(parts, "und")}`;
  },
  mapSetupIntro: (perPlayer) =>
    `Nehmt die folgenden Gebiete und platziert sie wie in der Abbildung der Karte gezeigt${perPlayer ? " (F steht für die Fraktionsanzahl)" : ""}:`,
  tiles: (count, kind, terrains) => `${amount(count)} × ${tilesOf(count, kind, terrains)}`,
  eventHeading: (round) => `*${round}. Runde:*`,
  mapCaption: (counts) => (counts.length ? `${counts.join("/")}-SPIELER-SZENARIO` : "KARTENAUFBAU DES SZENARIOS"),
};
