// What a double-click on the shown PDF lands on: the header picture or a map,
// and the card that map has in the Maps & images dialog. In PDF points from
// the page's top-left.

import type { PlacedMap } from "./map-place.ts";
import { headerArgument } from "./typst-source.ts";
import { MAPS_DIR } from "./upload-names.ts";

/** A spot on a page, in PDF points. */
export interface Point {
  x: number;
  y: number;
}

// Where banner() in lib/book.typ puts the header picture on a scenario's first
// page: 68.9pt wide, centred in a slot as high as the banner. Change both
// together. The slot's left side is the left margin plus 34.7pt, its top the
// top margin less 36pt. The height here is that of the tallest picture, not of
// the slot, so the frame around it keeps the jump to the source.
export const HEADER_PICTURE_BOX = {
  left: 77.22,
  width: 68.9,
  height: 76,
  /** The middle of it, by the banner's `lines`. */
  middle: { 1: 94.08, 2: 112.38 },
} as const;

/** How many lines the banner's title has room for: `lines` of #scenario. */
export type BannerLines = keyof typeof HEADER_PICTURE_BOX.middle;

/** The banner's lines, or null when the source has no header picture. */
export function headerLines(source: string): BannerLines | null {
  if (!headerArgument(source, "image")) return null;
  return headerArgument(source, "lines")?.content === "2" ? 2 : 1;
}

/** Whether a spot on the first page is on the header picture. */
export function onHeaderPicture({ x, y }: Point, lines: BannerLines): boolean {
  const { left, width, height, middle } = HEADER_PICTURE_BOX;
  return x >= left && x <= left + width && Math.abs(y - middle[lines]) <= height / 2;
}

/** The index of the map at a spot of a 1-based page, the one drawn on top; null when there is none. */
export function mapAt(maps: readonly PlacedMap[], page: number, { x, y }: Point): number | null {
  for (let index = maps.length - 1; index >= 0; index--) {
    const map = maps[index];
    if (map.page !== page || x < map.left || x > map.left + map.width) continue;
    if (y >= map.top && y <= map.top + map.height) return index;
  }
  return null;
}

/**
 * The id of the upload staged as the map of this name, as in `#map("…")`; null
 * for a picture of the book. Of two staged under one name, the last one's file
 * is the one built.
 */
export function cardForMap(cards: readonly { id: number; path: string | null }[], name: string): number | null {
  return [...cards].reverse().find((card) => card.path === `${MAPS_DIR}${name}`)?.id ?? null;
}
