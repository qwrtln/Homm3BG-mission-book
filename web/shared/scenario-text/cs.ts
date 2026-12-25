import type { ScenarioText, TileKind } from "./types.ts";

type Forms = readonly [string, string, string];

/** 1, then 2-4, then the rest. */
function plural(n: number, [one, few, many]: Forms): string {
  if (n === 1) return one;
  return n >= 2 && n <= 4 ? few : many;
}

const TILES: Readonly<Record<TileKind, Forms>> = {
  starting: ["Startovní (I) Dílek Mapy", "Startovní (I) Dílky Mapy", "Startovních (I) Dílků Mapy"],
  far: ["Vzdálený (II--III) Dílek Mapy", "Vzdálené (II--III) Dílky Mapy", "Vzdálených (II--III) Dílků Mapy"],
  near: ["Blízký (IV--V) Dílek Mapy", "Blízké (IV--V) Dílky Mapy", "Blízkých (IV--V) Dílků Mapy"],
  center: ["Středový (VI--VII) Dílek Mapy", "Středové (VI--VII) Dílky Mapy", "Středových (VI--VII) Dílků Mapy"],
};

export const cs: ScenarioText = {
  kinds: { clash: "Střet", coops: "Kooperativní Scénář", alliances: "Scénář Aliance" },
  anchors: {
    author: "*Autor:* ...",
    lore: "_... 1--2 dva odstavce, které uvedou příběh ..._",
    rounds: "... Kol",
    playerCounts: "*Počet Hráčů:* ...",
    resources: "*Úvodní Suroviny:* X~:gold:, Y~:building_materials:, Z~:valuables:",
    income: "*Úvodní Příjem:* A~:gold:, B~:building_materials:, C~:valuables:",
    startingUnits: [
      "*Úvodní Jednotky:*",
      "  - Hrstka :bronze: ...",
      "  - Tlupa :silver: ...",
      "  - :golden:",
      "  - :azure:",
    ].join("\n"),
    buildings: "*Městské Budovy:* :bronze: Obydlí ...",
    tilePool: "*Dílky Mapy na ruce:* Každý hráč si vezme X [náhodných] Blízkých/Vzdálených (A--B) Dílků Mapy ...",
    mapSetup: [
      "Vezměte následující Dílky Mapy a uspořádejte je, jak je uvedeno ve Scénáři:",
      "  - W × Startovní (I) Dílek Mapy",
      "  - X × Vzdálený (II--III) Dílek Mapy",
      "  - Y × Blízký (IV--V) Dílek Mapy",
      "  - Z × Středový (VI--VII) Dílek Mapy",
    ].join("\n"),
    victory: "== Podmínky Vítězství\n\n  ...",
    defeat: "== Podmínky Porážky\n\n  ...",
    timedEvents: "*2. Kolo:*\n  - ...\n  - ...",
    rules: "== Dodatečná Pravidla\n\n  - ...",
    maps: '// Pojmenujte svou mapu v assets/maps/ a odstraňte značky //:\n// #map("your_map.png", width: 12.6cm)',
  },
  labels: {
    author: "*Autor:*",
    playerCount: "*Počet Hráčů:*",
    resources: "*Úvodní Suroviny:*",
    income: "*Úvodní Příjem:*",
    startingUnits: "*Úvodní Jednotky:*",
    buildings: "*Městské Budovy:*",
    tilePool: "*Dílky Mapy na ruce:*",
  },
  headings: {
    victory: "Podmínky Vítězství",
    defeat: "Podmínky Porážky",
    events: "Časované Události",
    rules: "Dodatečná Pravidla",
  },
  none: "Žádné",
  untitled: "Scénář bez názvu",
  buildings: {
    bronze: ":bronze:~Obydlí",
    silver: ":silver:~Obydlí",
    golden: ":golden:~Obydlí",
    city_hall: "Radnice",
    citadel: "Citadela",
    mage_guild: "Cech Mágů",
    building_special_tent: ":building_special_tent-12:~Budova",
    building_special_gears: ":building_special_gears-12:~Budova",
  },
  defaultUnits: ["Tlupa nejlevnějších :bronze: Jednotek", "Hrstka nejdražších :bronze: Jednotek"].join("\n"),
  eventChips: [
    "Odstraňte z mapy všechny Černé Kostičky.",
    "Všichni Hrdinové získávají +1~:movement:.",
    "Každý hráč může Hledat (2) :artifact:.",
  ],
  ruleChips: [
    "Souboje s Neutrálními Jednotkami VII Úrovně nelze přeskočit.",
    "Nemůžete najmout Sekundárního Hrdinu.",
    "*Obelisk:* Hoďte 1~:resource: nebo :treasure:.",
  ],
  rounds: (count) => `${count} ${plural(count, ["Kolo", "Kola", "Kol"])}`,
  either: (items) => `${items.slice(0, -1).join(", ")} nebo ${items[items.length - 1]}`,
  tilePool: (far, near) => {
    const random: Forms = ["náhodný", "náhodné", "náhodných"];
    const parts: string[] = [];
    if (far > 0) parts.push(`${far} ${plural(far, random)} ${plural(far, TILES.far)}`);
    if (near > 0) parts.push(`${near} ${plural(near, random)} ${plural(near, TILES.near)}`);
    return `Každý hráč si vezme ${parts.join(" a ")}`;
  },
  mapSetupIntro: (perPlayer) =>
    `Vezměte následující Dílky Mapy a uspořádejte je, jak je uvedeno ve Scénáři${perPlayer ? " (H znamená počet hráčů)" : ""}:`,
  tiles: (count, kind) => {
    if (typeof count === "object") {
      return `${count.perPlayer === 1 ? "" : count.perPlayer}H × ${TILES[kind][2]}`;
    }
    return `${count} × ${plural(count, TILES[kind])}`;
  },
  eventHeading: (round) => `*${round}. Kolo:*`,
  mapCaption: (counts) => {
    const last = counts.at(-1);
    if (last === undefined) return "ROZLOŽENÍ MAPY SCÉNÁŘE";
    return `SCÉNÁŘ PRO ${counts.join("/")} ${last <= 4 ? "HRÁČE" : "HRÁČŮ"}`;
  },
};
