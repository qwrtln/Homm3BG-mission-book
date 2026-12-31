// How a count of Map Tiles divides into Sea and Subterranean ones: the part of
// the wording every language decides in the same way.

import type { Terrain, TileAmount, TileTerrains } from "./types.ts";

export interface TerrainSplit {
  /** The one terrain all the Map Tiles have, named with the Tile itself; null when they differ. */
  whole: Terrain | null;
  /** Else how many are of each terrain, for "2 of which must be …", in the unit of the count. */
  parts: { terrain: Terrain; count: TileAmount }[];
}

/** Divides a count of Map Tiles by terrain. */
export function terrainSplit(count: TileAmount, terrains: TileTerrains = {}): TerrainSplit {
  const perPlayer = typeof count === "object";
  const total = perPlayer ? count.perPlayer : count;
  const used = (["sea", "subterranean"] as const).filter((terrain) => (terrains[terrain] ?? 0) > 0);
  const whole = used.find((terrain) => terrains[terrain] === total) ?? null;
  if (whole) return { whole, parts: [] };
  const parts = used.map((terrain) => {
    const n = terrains[terrain] ?? 0;
    return { terrain, count: perPlayer ? { perPlayer: n } : n };
  });
  return { whole, parts };
}

/** Joins the Map Tile Pool's kinds with `and`, after a comma when the first one ends in an "of which" clause. */
export function joinKinds(kinds: readonly string[], and: string): string {
  return kinds.join(kinds[0]?.includes(", ") ? `, ${and} ` : ` ${and} `);
}
