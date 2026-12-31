// The map names in a scenario's source that no file has, each with the name
// its writer most likely meant. Pure: diagnostics.ts gives it the names there are.

import { bareMapName } from "./book-maps.ts";
import type { Finding } from "./finding.ts";
import { mapNameSpans } from "./map-place.ts";

/**
 * Pictures of the book that got a name which their old one does not lead to.
 * Older drafts still use these. The other renamed ones differ in case and
 * separators only.
 */
export const RENAMED_MAPS: Readonly<Record<string, string>> = {
  "TreasureIsland_6p.png": "treasure_island_2-6p.png",
  "blood_ore.png": "blood_for_ore.png",
  "center-tile.png": "random_scenario_center_tile.png",
  "close_to_enemies_p1.png": "close_to_enemies_1p.png",
  "close_to_enemies_p2.png": "close_to_enemies_2p.png",
  "close_to_enemies_p3.png": "close_to_enemies_3p.png",
  "close_to_enemies_p4.png": "close_to_enemies_4p.png",
  "close_to_enemies_p5.png": "close_to_enemies_5p.png",
  "close_to_enemies_p6.png": "close_to_enemies_6p.png",
  "dragon-valley-4p-short.png": "dragon_valley_short_4p.png",
  "emerald-1.png": "emerald_island_1p.png",
  "emerald-2.png": "emerald_island_2p.png",
  "emerald-3.png": "emerald_island_3p.png",
  "emerald-4.png": "emerald_island_4p.png",
  "free-for-all-xl-1.png": "random_scenario_free_for_all_xl_1.png",
  "free-for-all-xl-2.png": "random_scenario_free_for_all_xl_2.png",
  "free-for-all-xl-3.png": "random_scenario_free_for_all_xl_3.png",
  "free-for-all-xl-4.png": "random_scenario_free_for_all_xl_4.png",
  "free-for-all-xl-5.png": "random_scenario_free_for_all_xl_5.png",
  "free-for-all-xl-6.png": "random_scenario_free_for_all_xl_6.png",
  "free-for-all-xl-far-1.png": "random_scenario_free_for_all_xl_far_1.png",
  "free-for-all-xl-far-2.png": "random_scenario_free_for_all_xl_far_2.png",
  "free-for-all-xl-finish.png": "random_scenario_free_for_all_xl_finish.png",
  "king_of_the_hill-6p.png": "random_scenario_king_of_the_hill_6p.png",
  "medium.png": "random_scenario_medium.png",
  "near-tile.png": "random_scenario_near_tile.png",
  "rise-from-exile-6p.png": "rise_from_exile_3_5-6p.png",
  "rise-from-exile.png": "rise_from_exile_2_4p.png",
  "the-hunt-2.png": "the_hunt_2p.png",
  "the-hunt-3.png": "the_hunt_3p.png",
  "the_ambushed_accord_px.png": "the_ambushed_accord_2-6p.png",
  "titans-1.png": "titans_stronghold_1p.png",
  "titans-2.png": "titans_stronghold_2p.png",
  "titans-3.png": "titans_stronghold_3p.png",
  "titans-4.png": "titans_stronghold_4p.png",
  "titans-5.png": "titans_stronghold_5p.png",
  "titans-6.png": "titans_stronghold_6p.png",
};

/** More names than this are no help, so none is offered. */
const MAX_OFFERED = 6;

/** How many letters have to be put in, left out or changed to turn one word into the other. */
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, n) => n);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    row = next;
  }
  return row[b.length];
}

/** The names a missing one may stand for, all equally likely. */
function meant(name: string, known: readonly string[]): string[] {
  if (Object.hasOwn(RENAMED_MAPS, name) && known.includes(RENAMED_MAPS[name])) return [RENAMED_MAPS[name]];
  const bare = bareMapName(name);
  const same = known.filter((other) => bareMapName(other) === bare);
  if (same.length > 0) return same;
  // The player counts or another ending left out.
  const longer = bare.length < 5 ? [] : known.filter((other) => bareMapName(other).startsWith(bare));
  if (longer.length > 0) return longer;
  // One slip in a short name, up to three in a long one.
  let nearest = Math.min(3, Math.floor(bare.length / 4));
  let close: string[] = [];
  for (const other of known) {
    const distance = editDistance(bare, bareMapName(other));
    if (distance > nearest) continue;
    if (distance < nearest) close = [];
    nearest = distance;
    close.push(other);
  }
  return close;
}

const listed = (names: string[]): string =>
  names.length === 1
    ? `"${names[0]}"`
    : `${names
        .slice(0, -1)
        .map((name) => `"${name}"`)
        .join(", ")} or "${names.at(-1)}"`;

/**
 * An error for each #map whose file does not exist, since the build fails on it.
 *
 * @param known the file names there are: the book's maps and the uploads
 */
export function checkMaps(source: string, known: Iterable<string>): Finding[] {
  const names = [...new Set(known)].sort();
  return mapNameSpans(source)
    .filter(({ name }) => !names.includes(name))
    .map(({ name, from, to }) => {
      const offered = meant(name, names);
      const advice =
        offered.length > 0 && offered.length <= MAX_OFFERED
          ? `Perhaps you meant ${listed(offered)}?`
          : "Add it under Maps & images.";
      return {
        from,
        to,
        severity: "error",
        rule: "map-not-found",
        message: `${name ? `Map "${name}" was not found.` : "This map has no file name."} ${advice}`,
        ...(offered.length === 1 && {
          fix: { label: `Use "${offered[0]}"`, changes: [{ from, to, insert: offered[0] }] },
        }),
      };
    });
}
