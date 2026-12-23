// Text runs from what pdf.js reads of a page. A glyph is a picture, so it has no
// text item of its own, only the name its marked content is tagged with, and its
// place comes from the page's drawing commands.

import type { TextRun } from "./page-match.ts";

/** A glyph reaches this share of its height below the text's baseline. */
const DESCENT = 0.15;

/** A pdf.js text item, or the start or end of marked content. */
export type ContentItem =
  | { str: string; transform: number[]; width: number; height: number }
  | { type: string; id?: string };

/** The page's drawing commands, as pdf.js lists them. */
export interface OperatorList {
  fnArray: readonly number[];
  // biome-ignore lint/suspicious/noExplicitAny: each command has arguments of its own shape
  argsArray: readonly any[];
}

/** pdf.js's numbers for the commands read here. */
export interface OperatorCodes {
  save: number;
  restore: number;
  transform: number;
  constructPath: number;
  beginMarkedContent: number;
  beginMarkedContentProps: number;
  endMarkedContent: number;
}

/** PDF coordinates: left, bottom, right, top. */
type Box = readonly [number, number, number, number];

/** What the transform m makes of a box; neither turns it, as nothing in the book is turned. */
function place(m: readonly number[], [left, bottom, right, top]: Box): Box {
  const x = [m[0] * left + m[4], m[0] * right + m[4]];
  const y = [m[3] * bottom + m[5], m[3] * top + m[5]];
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
}

/**
 * Where each piece of marked content draws, by its number on the page. A vector
 * picture first draws the frame it is clipped to. A bitmap fills the unit square of its
 * transform, and pdf.js lists that transform even for a bitmap it skips.
 */
export function markedBoxes({ fnArray, argsArray }: OperatorList, ops: OperatorCodes): Map<number, Box> {
  const frames = new Map<number, Box>();
  const squares = new Map<number, Box>();
  const saved: number[][] = [];
  const open: (number | null)[] = [];
  let m = [1, 0, 0, 1, 0, 0];
  fnArray.forEach((command, index) => {
    const args = argsArray[index];
    const id = open.at(-1) ?? null;
    if (command === ops.save) saved.push(m);
    else if (command === ops.restore) m = saved.pop() ?? m;
    else if (command === ops.beginMarkedContent) open.push(null);
    else if (command === ops.beginMarkedContentProps) open.push(typeof args[1] === "number" ? args[1] : null);
    else if (command === ops.endMarkedContent) open.pop();
    else if (command === ops.transform) {
      const [a, b, c, d, e, f] = args;
      m = [
        m[0] * a + m[2] * b,
        m[1] * a + m[3] * b,
        m[0] * c + m[2] * d,
        m[1] * c + m[3] * d,
        m[0] * e + m[2] * f + m[4],
        m[1] * e + m[3] * f + m[5],
      ];
      if (id !== null) squares.set(id, place(m, [0, 0, 1, 1]));
    } else if (command === ops.constructPath && id !== null && args[2] && !frames.has(id)) {
      const [left, bottom, right, top] = args[2];
      frames.set(id, place(m, [left, bottom, right, top]));
    }
  });
  return new Map([...squares, ...frames]);
}

/**
 * The runs of a page in reading order.
 *
 * @param glyphs glyph name by marked content id, such as "p12R_mc3"
 * @param boxes from markedBoxes(); null when not read, which leaves the glyphs unplaced
 * @param toPage from PDF coordinates to points from the page's top-left
 */
export function glyphRuns(
  items: readonly ContentItem[],
  glyphs: ReadonlyMap<string, string>,
  boxes: ReadonlyMap<number, Box> | null,
  toPage: (x: number, y: number) => number[],
): TextRun[] {
  const runs: TextRun[] = [];
  for (const item of items) {
    if (!("str" in item)) {
      const name = glyphs.get(item.id ?? "");
      if (name && !boxes) runs.push({ str: name, x: 0, y: 0, width: 0, height: 0, glyph: true, unplaced: true });
      const box = boxes?.get(Number(item.id?.split("_mc")[1]));
      if (!name || !box) continue;
      const [left, bottom, right, top] = box;
      const height = (top - bottom) * (1 - DESCENT);
      const [x, y] = toPage(left, top - height);
      runs.push({ str: name, x, y, width: right - left, height, glyph: true });
      continue;
    }
    if (!item.str) continue;
    const [a, b, c, d, e, f] = item.transform;
    const [x, y] = toPage(e, f);
    runs.push({
      str: item.str,
      x,
      y,
      width: item.width || Math.hypot(a, b) * item.str.length * 0.5,
      height: item.height || Math.hypot(c, d),
    });
  }
  return runs;
}
