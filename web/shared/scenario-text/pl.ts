import type { ScenarioText, TileKind } from "./types.ts";

type Forms = readonly [string, string, string];

/** 1, then 2-4 (but not 12-14), then the rest. */
function plural(n: number, [one, few, many]: Forms): string {
  if (n === 1) return one;
  return n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
}

const TILES: Readonly<Record<TileKind, Forms>> = {
  starting: ["Początkowy (I) Kafelek Mapy", "Początkowe (I) Kafelki Mapy", "Początkowych (I) Kafelków Mapy"],
  far: ["Daleki (II--III) Kafelek Mapy", "Dalekie (II--III) Kafelki Mapy", "Dalekich (II--III) Kafelków Mapy"],
  near: ["Bliski (IV--V) Kafelek Mapy", "Bliskie (IV--V) Kafelki Mapy", "Bliskich (IV--V) Kafelków Mapy"],
  center: [
    "Centralny (VI--VII) Kafelek Mapy",
    "Centralne (VI--VII) Kafelki Mapy",
    "Centralnych (VI--VII) Kafelków Mapy",
  ],
};

export const pl: ScenarioText = {
  kinds: { clash: "Tryb Starcia", coops: "Tryb Kooperacyjny", alliances: "Tryb Sojuszu" },
  anchors: {
    author: "*Autor:* ...",
    lore: "_... 1--2 dwa akapity wprowadzające w historię ..._",
    rounds: "... Rund",
    playerCounts: "*Liczba Graczy:* ...",
    resources: "*Zasoby Początkowe:* X~:gold:, Y~:building_materials:, Z~:valuables:",
    income: "*Początkowy Przychód:* A~:gold:, B~:building_materials:, C~:valuables:",
    startingUnits: [
      "*Jednostki Początkowe:*",
      "  - „Garstka” :bronze: ...",
      "  - „Grupa” :silver: ...",
      "  - :golden:",
      "  - :azure:",
    ].join("\n"),
    buildings: "*Budynki Początkowe:* :bronze: Siedlisko ...",
    tilePool: "*Pula Kafelków Mapy:* Każdy gracz losuje X [losowych] Bliskich/Dalekich (A--B) Kafelków Mapy ...",
    mapSetup: [
      "Weź następujące Kafelki Mapy i ułóż je zgodnie z układem mapy Scenariusza:",
      "  - W × Początkowy (I) Kafelek Mapy",
      "  - X × Daleki (II--III) Kafelek Mapy",
      "  - Y × Bliski (IV--V) Kafelek Mapy",
      "  - Z × Centralny (VI--VII) Kafelek Mapy",
    ].join("\n"),
    victory: "== Warunki Zwycięstwa\n\n  ...",
    defeat: "== Warunki Przegranej\n\n  ...",
    timedEvents: "*2. Runda:*\n  - ...\n  - ...",
    rules: "== Dodatkowe Zasady\n\n  - ...",
    maps: '// Nazwij mapę w assets/maps/ i usuń znaki //:\n// #map("your_map.png", width: 12.6cm)',
  },
  labels: {
    author: "*Autor:*",
    playerCount: "*Liczba Graczy:*",
    resources: "*Zasoby Początkowe:*",
    income: "*Początkowy Przychód:*",
    startingUnits: "*Jednostki Początkowe:*",
    buildings: "*Budynki Początkowe:*",
    tilePool: "*Pula Kafelków Mapy:*",
  },
  headings: {
    victory: "Warunki Zwycięstwa",
    defeat: "Warunki Przegranej",
    events: "Wydarzenia Czasowe",
    rules: "Dodatkowe Zasady",
  },
  none: "Brak",
  untitled: "Scenariusz bez tytułu",
  buildings: {
    bronze: ":bronze:~Siedlisko",
    silver: ":silver:~Siedlisko",
    golden: ":golden:~Siedlisko",
    city_hall: "Ratusz",
    citadel: "Cytadela",
    mage_guild: "Gildia Magów",
    building_special_tent: ":building_special_tent-12:~Budynek",
    building_special_gears: ":building_special_gears-12:~Budynek",
  },
  defaultUnits: ["„Grupa” najtańszych :bronze: Jednostek", "„Garstka” najdroższych :bronze: Jednostek"].join("\n"),
  eventChips: [
    "Usuń z~mapy wszystkie Czarne Kostki.",
    "Wszyscy Bohaterowie otrzymują +1~:movement:.",
    "Każdy gracz może Przeszukać (2) :artifact:.",
  ],
  ruleChips: [
    "Walk z~Jednostkami Neutralnymi VII Poziomu nie można pominąć.",
    "Nie możesz rekrutować Bohatera Pomocniczego.",
    "*Obelisk:* Rzuć 1~:resource: lub :treasure:.",
  ],
  rounds: (count) => `${count} ${plural(count, ["Runda", "Rundy", "Rund"])}`,
  either: (items) => `${items.slice(0, -1).join(", ")} lub ${items[items.length - 1]}`,
  tilePool: (far, near) => {
    const parts: string[] = [];
    if (far > 0) parts.push(`${far} ${plural(far, TILES.far)}`);
    if (near > 0) parts.push(`${near} ${plural(near, TILES.near)}`);
    return `Każdy gracz losuje ${parts.join(" i ")}`;
  },
  mapSetupIntro: (perPlayer) =>
    `Weź następujące Kafelki Mapy i ułóż je zgodnie z układem mapy Scenariusza${perPlayer ? " (G oznacza liczbę graczy)" : ""}:`,
  tiles: (count, kind) => {
    if (typeof count === "object") {
      return `${count.perPlayer === 1 ? "" : count.perPlayer}G × ${TILES[kind][2]}`;
    }
    return `${count} × ${plural(count, TILES[kind])}`;
  },
  eventHeading: (round) => `*${round}. Runda:*`,
  mapCaption: (counts) => (counts.length ? `SCENARIUSZ ${counts.join("/")}-OSOBOWY` : "UKŁAD MAPY SCENARIUSZA"),
};
