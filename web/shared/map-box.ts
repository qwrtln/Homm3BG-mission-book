// The boxes of a map dragged on the PDF: where the pointer, the page, the text
// columns and the text on it let it stand. In PDF points from the page's top-left.

import type { PlacedMap } from "./map-place.ts";
import type { PageRect } from "./page-diff.ts";
import type { TextRun } from "./page-match.ts";

/** A page's size in PDF points. */
interface PageSize {
  width: number;
  height: number;
}

// The page's text area and its two columns, in points: the margins
// of #mission-book and the gutter of #columns in lib/book.typ. Change them together.
const TOP = 68.88;
const BOTTOM = 760.39;
const COLUMNS: (readonly [from: number, to: number])[] = [
  [42.52, 283.47],
  [311.81, 552.76],
];
/** Between the last text and a map under it. */
const GAP = 12;
/** Kept free under a map for its caption. */
const CAPTION_ROOM = 26;
const SMALLEST_SPACE = 80;

/** The strip along the body's top and bottom edge that scrolls it, in px. */
const SCROLL_EDGE_PX = 48;
/** The scroll speed at the edge itself and beyond, in px per second. */
const SCROLL_SPEED = 900;
/** The narrowest a resize makes a map, in PDF points (2 cm). */
const MIN_WIDTH = 57;
/** How near a side of the map must be to a text column's edge to stop there, in PDF points (3.5 mm). */
const EDGE_PT = 10;
/** The same for a caption, which is smaller. */
const CAPTION_EDGE_PT = 5;
/** How far under its map a caption hangs when nothing places it, in PDF points: 0.6em in #map of lib/book.typ. Change them together. */
const CAPTION_GAP = 7.17;
/** A drop closer to the old box than this changes nothing, in PDF points. */
export const SAME_PT = 0.5;

export const CORNERS = ["nw", "ne", "sw", "se"] as const;
export type Corner = (typeof CORNERS)[number];

/**
 * How fast the body scrolls with the pointer at `y`, in px per second: negative
 * upwards, 0 away from the edges, faster closer to an edge.
 */
export function edgeSpeed(y: number, top: number, bottom: number): number {
  const up = Math.min(Math.max((top + SCROLL_EDGE_PX - y) / SCROLL_EDGE_PX, 0), 1);
  const down = Math.min(Math.max((y - (bottom - SCROLL_EDGE_PX)) / SCROLL_EDGE_PX, 0), 1);
  return (down * down - up * up) * SCROLL_SPEED;
}

/** The index of the span that holds `y`, or else of the nearest one; -1 with no spans. */
export function nearestSpan(y: number, spans: readonly { top: number; bottom: number }[]): number {
  let best = -1;
  let gap = Number.POSITIVE_INFINITY;
  spans.forEach(({ top, bottom }, index) => {
    const distance = Math.max(top - y, y - bottom, 0);
    if (distance < gap) {
      best = index;
      gap = distance;
    }
  });
  return best;
}

/** A box of this size around a middle point, moved as little as needed to lie on the page. */
export function boxAt(x: number, y: number, width: number, height: number, page: PageSize): PageRect {
  return {
    left: Math.max(Math.min(x - width / 2, page.width - width), 0),
    top: Math.max(Math.min(y - height / 2, page.height - height), 0),
    width,
    height,
  };
}

/**
 * The box after `corner` is pulled to a point: the opposite corner stays, so do
 * the proportions, and the box stays on the page. The page wins over MIN_WIDTH.
 */
export function resizedBox(box: PageRect, corner: Corner, x: number, y: number, page: PageSize): PageRect {
  const east = corner.endsWith("e");
  const south = corner.startsWith("s");
  const fixedX = east ? box.left : box.left + box.width;
  const fixedY = south ? box.top : box.top + box.height;
  const ratio = box.height / box.width;
  // The point's nearest place on the box's diagonal.
  const pulled = ((x - fixedX) * (east ? 1 : -1) + (y - fixedY) * (south ? 1 : -1) * ratio) / (1 + ratio * ratio);
  const room = Math.min(east ? page.width - fixedX : fixedX, (south ? page.height - fixedY : fixedY) / ratio);
  const width = Math.max(Math.min(Math.max(pulled, MIN_WIDTH), room), 1);
  const height = width * ratio;
  return { left: east ? fixedX : fixedX - width, top: south ? fixedY : fixedY - height, width, height };
}

/** The move that brings one of the pairs together: the shortest one, or 0 when none is near. */
function pull(pairs: readonly (readonly [side: number, edge: number])[], within = EDGE_PT): number {
  const moves = pairs.map(([side, edge]) => edge - side).filter((by) => Math.abs(by) <= within);
  return moves.reduce((best, by) => (Math.abs(by) < Math.abs(best) ? by : best), moves[0] ?? 0);
}

/** The box flush with the edges of the text columns it is near, sideways and up or down on their own. */
export function atColumnEdges(box: PageRect): PageRect {
  const right = box.left + box.width;
  const sideways = COLUMNS.flatMap(([from, to]) => [[box.left, from] as const, [right, to] as const]);
  const upright = [[box.top, TOP] as const, [box.top + box.height, BOTTOM] as const];
  return { ...box, left: box.left + pull(sideways), top: box.top + pull(upright) };
}

/** A caption under the middle of its map, right below it or flush with a text column's edge when it is near one of these. */
export function captionNear(box: PageRect, map: PageRect): PageRect {
  const middle = [box.left + box.width / 2, map.left + map.width / 2] as const;
  const sides = COLUMNS.flatMap(([from, to]) => [[box.left, from] as const, [box.left + box.width, to] as const]);
  const below = [box.top, map.top + map.height + CAPTION_GAP] as const;
  return {
    ...box,
    left: box.left + pull([middle, ...sides], CAPTION_EDGE_PT),
    top: box.top + pull([below], CAPTION_EDGE_PT),
  };
}

/** A resized box whose pulled corner stops at the edge of a text column, at its side or its end, when it is near one. */
export function resizedToColumn(box: PageRect, corner: Corner, page: PageSize): PageRect {
  const east = corner.endsWith("e");
  const side = east ? box.left + box.width : box.left;
  const south = corner.startsWith("s");
  const end = south ? box.top + box.height : box.top;
  const sideways = pull(COLUMNS.map(([from, to]) => [side, east ? to : from] as const));
  const upright = pull([[end, south ? BOTTOM : TOP]]);
  if (!sideways && !upright) return box;
  const ratio = box.height / box.width;
  // The proportions stay, so only the nearer of the two edges can hold it.
  const wider =
    sideways && (!upright || Math.abs(sideways) <= Math.abs(upright))
      ? sideways * (east ? 1 : -1)
      : (upright * (south ? 1 : -1)) / ratio;
  return resizedBox(box, corner, side + wider * (east ? 1 : -1), end + wider * ratio * (south ? 1 : -1), page);
}

/** How far apart the middles of two boxes are. */
export function middleDistance(a: PageRect, b: PageRect): number {
  return Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2);
}

/** How far a map may land from where it was dropped, in PDF points: `at` is rounded to 0.1 mm. */
const LANDED_PT = 1;

/**
 * Whether the compiler put a map of this name on the page with its middle where
 * the box has it. The size may differ: the source can hold a newer width.
 */
export function landed(maps: readonly PlacedMap[], name: string, page: number, box: PageRect): boolean {
  return maps.some((map) => map.name === name && map.page === page && middleDistance(map, box) < LANDED_PT);
}

/** Whether a box lies in another one with no part outside. */
export function within(box: PageRect, outer: PageRect): boolean {
  return (
    box.left >= outer.left &&
    box.top >= outer.top &&
    box.left + box.width <= outer.left + outer.width &&
    box.top + box.height <= outer.top + outer.height
  );
}

/** Whether a drop leaves the map, or its caption, where and as it was. */
export function samePlace(map: PageRect & { page: number }, page: number, box: PageRect): boolean {
  return (
    page === map.page &&
    Math.abs(box.left - map.left) < SAME_PT &&
    Math.abs(box.top - map.top) < SAME_PT &&
    Math.abs(box.width - map.width) < SAME_PT &&
    Math.abs(box.height - map.height) < SAME_PT
  );
}

/** What the tag at the ghost says: the width, and the page when it is another one. */
export function tagText(map: PlacedMap, page: number, width: number): string {
  const size = `${((width * 2.54) / 72).toFixed(2)} cm`;
  return page === map.page ? size : `${size}, page ${page}`;
}

function bodyText(runs: readonly TextRun[]): TextRun[] {
  return runs.filter((run) => run.str.trim() !== "" && run.y >= TOP && run.y <= BOTTOM + 1);
}

/**
 * The box centred in the free space below the text and the other maps of the
 * column it is over, shrunk to fit (keeps proportions, never grows). Null when
 * it should not snap.
 *
 * @param others the boxes of the page's other maps and their captions
 */
export function snapped(box: PageRect, runs: readonly TextRun[], others: readonly PageRect[] = []): PageRect | null {
  const text = bodyText(runs);
  const middle = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const column = COLUMNS.find(([from, to]) => middle.x >= from && middle.x <= to);
  if (!text.length || !column) return null;
  const [from, to] = column;
  const bottoms = [
    ...text.map((run) => ({ left: run.x, right: run.x + run.width, bottom: run.y + run.height * 0.25 })),
    ...others.map(({ left, top, width, height }) => ({ left, right: left + width, bottom: top + height })),
  ]
    .filter(({ left, right }) => left < to && right > from)
    .map(({ bottom }) => bottom);
  const last = bottoms.length ? Math.max(...bottoms) : TOP - GAP;
  const start = last + GAP;
  const space = BOTTOM - CAPTION_ROOM - start;
  if (middle.y <= last || middle.y > BOTTOM || space < SMALLEST_SPACE) return null;
  const scale = Math.min(1, (to - from) / box.width, space / box.height);
  const width = box.width * scale;
  const height = box.height * scale;
  return { left: (from + to - width) / 2, top: start + (space - height) / 2, width, height };
}

/** Whether the box covers any run by more than a point. */
export function overText(box: PageRect, runs: readonly TextRun[]): boolean {
  return bodyText(runs).some(
    (run) =>
      Math.min(box.left + box.width, run.x + run.width) - Math.max(box.left, run.x) > 1 &&
      Math.min(box.top + box.height, run.y + run.height * 0.25) - Math.max(box.top, run.y - run.height) > 1,
  );
}

/** The runs that are not the map's own labels or caption, for a map standing at `own` on this page. */
function runsOutside(runs: readonly TextRun[], own: PageRect): TextRun[] {
  // A caption written as a label hangs a little further down on a tall map.
  const bottom = own.top + own.height + Math.max(CAPTION_ROOM, own.height * 0.15);
  return runs.filter((run) => {
    const x = run.x + run.width / 2;
    const y = run.y - run.height * 0.375;
    return x < own.left || x > own.left + own.width || y < own.top || y > bottom;
  });
}

/** A page's text without a map's own words: its labels, and its captions wherever they are. */
export function othersText(runs: readonly TextRun[], map: PlacedMap): TextRun[] {
  return runsOutside(runs, map).filter((run) => {
    const x = run.x + run.width / 2;
    const y = run.y - run.height / 2;
    return !map.captions.some(
      (box) => x >= box.left && x <= box.left + box.width && y >= box.top - 5 && y <= box.top + box.height + 5,
    );
  });
}
