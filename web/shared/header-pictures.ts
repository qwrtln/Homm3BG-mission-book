// The book's own pictures that the header image picker offers:
// the skills, spells and heroes (framed as medallions) of Heroes III, each in its
// own folder of assets/images/. Only their names are here.
// The pictures stay out of the bundle, and the picker loads each when it shows.

import { headerArgument } from "./typst-source.ts";
import { IMAGES_DIR } from "./upload-names.ts";

export interface HeaderPicture {
  label: string;
  /** Its repository path. */
  path: string;
}

export interface HeaderPictureGroup {
  title: string;
  pictures: readonly HeaderPicture[];
}

const SKILLS = [
  "Air Magic",
  "Archery",
  "Armorer",
  "Artillery",
  "Ballistics",
  "Diplomacy",
  "Eagle Eye",
  "Earth Magic",
  "Estates",
  "Fire Magic",
  "First Aid",
  "Intelligence",
  "Interference",
  "Leadership",
  "Learning",
  "Logistics",
  "Luck",
  "Mysticism",
  "Necromancy",
  "Offense",
  "Pathfinding",
  "Resistance",
  "Scholar",
  "Scouting",
  "Sorcery",
  "Tactics",
  "Water Magic",
  "Wisdom",
];

const SPELLS = [
  "Air Shield",
  "Anti-Magic",
  "Berserk",
  "Bless",
  "Blind",
  "Bloodlust",
  "Chain Lightning",
  "Clone",
  "Counterstrike",
  "Cure",
  "Curse",
  "Dimension Door",
  "Dispel",
  "Disrupting Ray",
  "Earthquake",
  "Fire Shield",
  "Fire Wall",
  "Fireball",
  "Fly",
  "Force Field",
  "Forgetfulness",
  "Fortune",
  "Frenzy",
  "Frost Ring",
  "Haste",
  "Implosion",
  "Inferno",
  "Land Mine",
  "Lightning Bolt",
  "Magic Arrow",
  "Magic Mirror",
  "Meteor Shower",
  "Mirth",
  "Misfortune",
  "Prayer",
  "Precision",
  "Protection from Air",
  "Protection from Earth",
  "Protection from Fire",
  "Protection from Water",
  "Quicksand",
  "Remove Obstacle",
  "Resurrection",
  "Sacrifice",
  "Shield",
  "Slayer",
  "Slow",
  "Sorrow",
  "Stone Skin",
  "Summon Air Elemental",
  "Summon Earth Elemental",
  "Summon Fire Elemental",
  "Summon Water Elemental",
  "Teleport",
  "Town Portal",
  "View Air",
  "View Earth",
  "Visions",
  "Water Walk",
  "Weakness",
];

/** The heroes by town. */
const HEROES: Readonly<Record<string, readonly string[]>> = {
  Castle: ["Adelaide", "Catherine", "Haart (Knight)", "Ingham", "Rion", "Tarnum (Castle)", "Valeska"],
  Rampart: ["Clancy", "Gelu", "Gem", "Ivor", "Melodia", "Mephala", "Tarnum (Rampart)"],
  Tower: ["Cyra", "Dracon", "Iona", "Josephine", "Solmyr", "Torosar"],
  Inferno: ["Ash", "Fiona", "Octavia", "Rashka", "Xyron", "Zydar"],
  Necropolis: ["Haart (Death Knight)", "Moandor", "Sandro", "Septienna", "Tamika", "Vidomina"],
  Dungeon: ["Alamar", "Deemer", "Jeddite", "Lorelei", "Mutare", "Sephinroth", "Tarnum (Dungeon)"],
  Stronghold: ["Crag Hack", "Dessa", "Gundula", "Shiva", "Tarnum (Stronghold)", "Yog"],
  Fortress: ["Adrienne", "Bron", "Gerwulf", "Merist", "Tarnum (Fortress)", "Tazar", "Wystan"],
  Conflux: ["Ciele", "Erdamon", "Luna", "Monere", "Pasis", "Tarnum (Conflux)"],
  Cove: ["Astra", "Casmetra", "Cassiopeia", "Jeremy", "Miriam", "Zilare"],
};

/** A picture is named after its label, in the folder of its kind. */
function picture(folder: "skills" | "spells" | "heroes", label: string): HeaderPicture {
  const name = label.toLowerCase().replace(/[()]/g, "").replace(/[ -]/g, "_");
  return { label, path: `${IMAGES_DIR}${folder}/${name}.png` };
}

/** The picker's tabs, the one it opens on first. */
export const HEADER_TABS = [
  { id: "game", label: "Skills & spells" },
  { id: "heroes", label: "Heroes" },
] as const;

export type HeaderTab = (typeof HEADER_TABS)[number]["id"];

export const HEADER_PICTURES: Readonly<Record<HeaderTab, readonly HeaderPictureGroup[]>> = {
  game: [
    { title: "Skills", pictures: SKILLS.map((label) => picture("skills", label)) },
    { title: "Spells", pictures: SPELLS.map((label) => picture("spells", label)) },
  ],
  heroes: Object.entries(HEROES).map(([title, names]) => ({
    title,
    pictures: names.map((label) => picture("heroes", label)),
  })),
};

/**
 * One tab's groups, with the pictures whose name or group title holds every
 * word of the query, and no empty group.
 */
export function searchHeaderPictures(tab: HeaderTab, query: string): HeaderPictureGroup[] {
  const words = query
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);
  return HEADER_PICTURES[tab]
    .map(({ title, pictures }) => ({
      title,
      pictures: pictures.filter(({ label }) => {
        const text = `${label} ${title}`.toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter(({ pictures }) => pictures.length > 0);
}

const LABELS: ReadonlyMap<string, string> = new Map(
  Object.values(HEADER_PICTURES).flatMap((groups) =>
    groups.flatMap(({ pictures }) => pictures.map(({ path, label }): [string, string] => [path, label])),
  ),
);

/** @returns the name of the picture at this path, "" when it is none of them */
export function headerPictureLabel(path: string): string {
  return LABELS.get(path) ?? "";
}

/** @returns the repository path of the picture the scenario's header names, null when it is none of them */
export function headerPictureIn(source: string): string | null {
  const image = headerArgument(source, "image");
  const path = `assets/${image?.content}`;
  return headerPictureLabel(path) ? path : null;
}
