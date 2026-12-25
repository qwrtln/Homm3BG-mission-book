import type { ScenarioText, TileKind } from "./types.ts";

type Forms = readonly [string, string];

const plural = (n: number, [one, many]: Forms): string => (n === 1 ? one : many);

const TILES: Readonly<Record<TileKind, Forms>> = {
  starting: ["Tuile de Départ (I)", "Tuiles de Départ (I)"],
  far: ["Tuile Lointaine (II--III)", "Tuiles Lointaines (II--III)"],
  near: ["Tuile Proche (IV--V)", "Tuiles Proches (IV--V)"],
  center: ["Tuile Centrale (VI--VII)", "Tuiles Centrales (VI--VII)"],
};

export const fr: ScenarioText = {
  kinds: { clash: "Scénario Affrontement", coops: "Scénario Coopératif", alliances: "Scénario Alliance" },
  anchors: {
    author: "*Auteur :* ...",
    lore: "_... 1--2 deux paragraphes pour planter le décor ..._",
    rounds: "... manches",
    playerCounts: "*Nombre de Joueurs :* ...",
    resources: "*Ressources de Départ :* X~:gold:, Y~:building_materials:, Z~:valuables:",
    income: "*Revenus de Départ :* A~:gold:, B~:building_materials:, C~:valuables:",
    startingUnits: [
      "*Unités de Départ :*",
      "  - «Quelques» :bronze: ...",
      "  - «Groupe» de :silver: ...",
      "  - :golden:",
      "  - :azure:",
    ].join("\n"),
    buildings: "*Bâtiments de Départ :* Demeure :bronze: ...",
    tilePool: "*Réserve de Tuiles :* Chaque Joueur prend X Tuiles Proches/Lointaines (A--B) [au hasard] ...",
    mapSetup: [
      "Prenez les Tuiles suivantes et disposez-les comme indiqué sur le schéma du Scénario :",
      "  - W × Tuile de Départ (I)",
      "  - X × Tuile Lointaine (II--III)",
      "  - Y × Tuile Proche (IV--V)",
      "  - Z × Tuile Centrale (VI--VII)",
    ].join("\n"),
    victory: "== Conditions de Victoire\n\n  ...",
    defeat: "== Conditions de Défaite\n\n  ...",
    timedEvents: "*Manche 2:*\n  - ...\n  - ...",
    rules: "== Règles Additionnelles\n\n  - ...",
    maps: '// Nommez votre carte dans assets/maps/ et retirez les signes // :\n// #map("your_map.png", width: 12.6cm)',
  },
  labels: {
    author: "*Auteur :*",
    playerCount: "*Nombre de Joueurs :*",
    resources: "*Ressources de Départ :*",
    income: "*Revenus de Départ :*",
    startingUnits: "*Unités de Départ :*",
    buildings: "*Bâtiments de Départ :*",
    tilePool: "*Réserve de Tuiles :*",
  },
  headings: {
    victory: "Conditions de Victoire",
    defeat: "Conditions de Défaite",
    events: "Événements programmés",
    rules: "Règles Additionnelles",
  },
  none: "Aucun",
  untitled: "Scénario sans titre",
  buildings: {
    bronze: "Demeure~:bronze:",
    silver: "Demeure~:silver:",
    golden: "Demeure~:golden:",
    city_hall: "Salle du Conseil",
    citadel: "Citadelle",
    mage_guild: "Guilde des Mages",
    building_special_tent: "Bâtiment~:building_special_tent-12:",
    building_special_gears: "Bâtiment~:building_special_gears-12:",
  },
  defaultUnits: ["«Groupe» d'Unités :bronze: les moins chères", "«Quelques» Unités :bronze: les plus chères"].join(
    "\n",
  ),
  eventChips: [
    "Retirez tous les Cubes Noirs du plateau.",
    "Les Héros gagnent +1~:movement:.",
    "Chaque Joueur peut Fouiller (2) :artifact:.",
  ],
  ruleChips: [
    "Les Combats contre les Unités Neutres de Niveau VII sont obligatoires.",
    "Vous ne pouvez pas recruter de Héros Secondaire.",
    "*Obélisque :* Lancez 1~:resource: ou :treasure:.",
  ],
  rounds: (count) => `${count} ${plural(count, ["manche", "manches"])}`,
  either: (items) => `${items.slice(0, -1).join(", ")} ou ${items[items.length - 1]}`,
  tilePool: (far, near) => {
    const parts: string[] = [];
    if (far > 0) parts.push(`${far} ${plural(far, TILES.far)}`);
    if (near > 0) parts.push(`${near} ${plural(near, TILES.near)}`);
    return `Chaque Joueur prend ${parts.join(" et ")} au hasard`;
  },
  mapSetupIntro: (perPlayer) =>
    `Prenez les Tuiles suivantes et disposez-les comme indiqué sur le schéma du Scénario${perPlayer ? " (J représente le nombre de joueurs)" : ""} :`,
  tiles: (count, kind) => {
    if (typeof count === "object") {
      return `${count.perPlayer === 1 ? "" : count.perPlayer}J × ${TILES[kind][1]}`;
    }
    return `${count} × ${plural(count, TILES[kind])}`;
  },
  eventHeading: (round) => `*Manche ${round}:*`,
  mapCaption: (counts) => {
    if (!counts.length) return "SCHÉMA DU SCÉNARIO";
    return `SCÉNARIO POUR ${counts.join("/")} ${counts.at(-1) === 1 ? "JOUEUR" : "JOUEURS"}`;
  },
};
