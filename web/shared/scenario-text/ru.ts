import type { ScenarioText, TileKind } from "./types.ts";

type Forms = readonly [string, string, string];

/** 1, 21 and so on, then 2-4 and 22-24, then the rest, 11-14 included. */
function plural(n: number, [one, few, many]: Forms): string {
  if (n % 10 === 1 && n % 100 !== 11) return one;
  return n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
}

const TILES: Readonly<Record<TileKind, Forms>> = {
  starting: ["Стартовый (I) фрагмент карты", "Стартовых (I) фрагмента карты", "Стартовых (I) фрагментов карты"],
  far: ["Дальний (II--III) фрагмент карты", "Дальних (II--III) фрагмента карты", "Дальних (II--III) фрагментов карты"],
  near: ["Ближний (IV--V) фрагмент карты", "Ближних (IV--V) фрагмента карты", "Ближних (IV--V) фрагментов карты"],
  center: [
    "Центральный (VI--VII) фрагмент карты",
    "Центральных (VI--VII) фрагмента карты",
    "Центральных (VI--VII) фрагментов карты",
  ],
};

// The book writes these kinds in lower case in a sentence.
const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

export const ru: ScenarioText = {
  kinds: { clash: "Сценарий столкновения", coops: "Кооперативный сценарий", alliances: "Сценарий альянса" },
  anchors: {
    author: "*Автор:* ...",
    lore: "_... 1--2 два абзаца, вводящие в историю ..._",
    rounds: "... раундов",
    playerCounts: "*Число игроков:* ...",
    resources: "*Стартовые ресурсы:* X~:gold:, Y~:building_materials:, Z~:valuables:",
    income: "*Стартовый доход:* A~:gold:, B~:building_materials:, C~:valuables:",
    startingUnits: [
      "*Стартовые отряды:*",
      "  - «few» :bronze: ...",
      "  - «pack» :silver: ...",
      "  - :golden:",
      "  - :azure:",
    ].join("\n"),
    buildings: "*Городские постройки:* :bronze: Жилище ...",
    tilePool: "*Набор фрагментов карты:* Каждый игрок берёт X [случайных] ближних/дальних (A--B) фрагментов карты ...",
    mapSetup: [
      "Возьмите следующие фрагменты карты и расположите по схеме карты сценария:",
      "  - W × Стартовый (I) фрагмент карты",
      "  - X × Дальний (II--III) фрагмент карты",
      "  - Y × Ближний (IV--V) фрагмент карты",
      "  - Z × Центральный (VI--VII) фрагмент карты",
    ].join("\n"),
    victory: "== Условия победы\n\n  ...",
    defeat: "== Условия поражения\n\n  ...",
    timedEvents: "*Раунд 2:*\n  - ...\n  - ...",
    rules: "== Дополнительные правила\n\n  - ...",
    maps: '// Назовите свою карту в assets/maps/ и уберите знаки //:\n// #map("your_map.png", width: 12.6cm)',
  },
  labels: {
    author: "*Автор:*",
    playerCount: "*Число игроков:*",
    resources: "*Стартовые ресурсы:*",
    income: "*Стартовый доход:*",
    startingUnits: "*Стартовые отряды:*",
    buildings: "*Городские постройки:*",
    tilePool: "*Набор фрагментов карты:*",
  },
  headings: {
    victory: "Условия победы",
    defeat: "Условия поражения",
    events: "События по раундам",
    rules: "Дополнительные правила",
  },
  none: "Нет",
  untitled: "Сценарий без названия",
  buildings: {
    bronze: ":bronze:~Жилище",
    silver: ":silver:~Жилище",
    golden: ":golden:~Жилище",
    city_hall: "Ратуша",
    citadel: "Цитадель",
    mage_guild: "Гильдия магов",
    building_special_tent: ":building_special_tent-12:~Постройка",
    building_special_gears: ":building_special_gears-12:~Постройка",
  },
  defaultUnits: ["«pack» самых дешёвых :bronze: отрядов", "«few» самых дорогих :bronze: отрядов"].join("\n"),
  eventChips: [
    "Уберите все чёрные кубики с карты.",
    "Все герои получают +1~:movement:.",
    "Каждый игрок может совершить поиск (2) :artifact:.",
  ],
  ruleChips: [
    "Сражения с нейтральными отрядами VII уровня нельзя пропустить.",
    "Вы не можете нанять вторичного героя.",
    "*Обелиск:* Бросьте 1~:resource: или :treasure:.",
  ],
  rounds: (count) => `${count} ${plural(count, ["раунд", "раунда", "раундов"])}`,
  either: (items) => `${items.slice(0, -1).join(", ")} или ${items[items.length - 1]}`,
  tilePool: (far, near) => {
    const random: Forms = ["случайный", "случайных", "случайных"];
    const parts: string[] = [];
    if (far > 0) parts.push(`${far} ${plural(far, random)} ${lower(plural(far, TILES.far))}`);
    if (near > 0) parts.push(`${near} ${plural(near, random)} ${lower(plural(near, TILES.near))}`);
    return `Каждый игрок берёт ${parts.join(" и ")}`;
  },
  mapSetupIntro: (perPlayer) =>
    `Возьмите следующие фрагменты карты и расположите по схеме карты сценария${perPlayer ? " (И --- число игроков)" : ""}:`,
  tiles: (count, kind) => {
    if (typeof count === "object") {
      return `${count.perPlayer === 1 ? "" : count.perPlayer}И × ${TILES[kind][2]}`;
    }
    return `${count} × ${plural(count, TILES[kind])}`;
  },
  eventHeading: (round) => `*Раунд ${round}:*`,
  mapCaption: (counts) => {
    const last = counts.at(-1);
    if (last === undefined) return "СХЕМА КАРТЫ СЦЕНАРИЯ";
    return `СЦЕНАРИЙ НА ${counts.join("/")} ${last <= 4 ? "ИГРОКА" : "ИГРОКОВ"}`;
  },
};
