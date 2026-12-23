// Finds the source line behind a double-click on a page. The compiler says
// nothing about where its text came from, so the words under the point are
// read from the PDF and looked for in the source.

import { withoutComments } from "./typst-source.ts";

/** A run of text on a PDF page, in PDF points from the page's top-left. A glyph is a run of its name. */
export interface TextRun {
  str: string;
  /** left edge */
  x: number;
  /** baseline */
  y: number;
  width: number;
  height: number;
  /** a word of its own, however close its neighbours stand */
  glyph?: boolean;
  /** a glyph whose place on the page was not read: x, y and size are 0 */
  unplaced?: boolean;
}

/**
 * The word under a point, the words around it on the same typeset line, and
 * the words just above and below it: in a table, its cell's other lines.
 */
export interface ClickedWords {
  word: string;
  before: string[];
  after: string[];
  above: string[];
  below: string[];
}

/** How many words on each side of the clicked one count as its context. */
const CONTEXT = 3;

/** Whether a run's baseline is within half its height of another. */
function sameBaseline(run: TextRun, baseline: number, height: number): boolean {
  return Math.abs(run.y - baseline) < height * 0.5;
}

/** The run under a point, or else the one beside it on its line: an icon sits right after its number. */
function runAt(runs: TextRun[], point: { x: number; y: number }): { run: TextRun; x: number } | null {
  const text = runs.filter((run) => run.str.trim() !== "");
  const under = text.find(
    (run) =>
      point.x >= run.x &&
      point.x <= run.x + run.width &&
      point.y >= run.y - run.height &&
      point.y <= run.y + run.height * 0.25,
  );
  if (under) return { run: under, x: point.x };
  const band = text.filter((run) => point.y >= run.y - run.height * 1.5 && point.y <= run.y + run.height * 0.5);
  let left: TextRun | null = null;
  for (const run of band) {
    const gap = point.x - (run.x + run.width);
    if (gap >= 0 && gap <= run.height * 1.5 && (!left || run.x > left.x)) left = run;
  }
  if (left) return { run: left, x: left.x + left.width };
  let right: TextRun | null = null;
  for (const run of band) {
    const gap = run.x - point.x;
    if (gap >= 0 && gap <= run.height * 0.5 && (!right || run.x < right.x)) right = run;
  }
  return right ? { run: right, x: right.x } : null;
}

/** The words of the runs on the nearest line above (-1) or below (1) that overlap a span. */
function wordsBeside(runs: TextRun[], hit: TextRun, span: { left: number; right: number }, side: 1 | -1): string[] {
  const overlapping = runs.filter(
    (run) =>
      run.str.trim() !== "" &&
      run.x <= span.right &&
      run.x + run.width >= span.left &&
      (run.y - hit.y) * side > hit.height * 0.5 &&
      (run.y - hit.y) * side < hit.height * 2.5,
  );
  if (overlapping.length === 0) return [];
  const nearest = overlapping.reduce((a, b) => ((b.y - a.y) * side < 0 ? b : a));
  return overlapping
    .filter((run) => sameBaseline(run, nearest.y, hit.height))
    .sort((a, b) => a.x - b.x)
    .flatMap((run) => run.str.split(/\s+/).filter(Boolean));
}

/**
 * The word under a point, with its neighbours on the same typeset line and
 * the words above and below it. A point on no text, like an icon after a
 * number, takes the word just left of it on its line.
 *
 * @param runs the page's text runs
 * @param point in PDF points from the page's top-left
 * @returns null when no text is under or beside the point
 */
export function wordsAt(runs: TextRun[], point: { x: number; y: number }): ClickedWords | null {
  const found = runAt(runs, point);
  if (!found) return null;
  const hit = found.run;

  // The runs on the hit's baseline, left to right, joined into one line.
  const line = runs.filter((run) => run.str !== "" && sameBaseline(run, hit.y, hit.height)).sort((a, b) => a.x - b.x);
  let text = "";
  let offset = 0;
  let hitStart = 0;
  let previous: TextRun | null = null;
  for (const run of line) {
    const gap = previous ? run.x - (previous.x + previous.width) : 0;
    const apart = gap > run.height * 0.15 || run.glyph || previous?.glyph;
    if (previous && apart && !/\s$/.test(text) && !/^\s/.test(run.str)) text += " ";
    if (run === hit) {
      const share = hit.width > 0 ? (found.x - hit.x) / hit.width : 0;
      hitStart = text.length;
      offset = text.length + Math.max(0, Math.min(Math.floor(share * hit.str.length), hit.str.length - 1));
    }
    text += run.str;
    previous = run;
  }

  const tokens: { start: number; end: number }[] = [];
  for (const match of text.matchAll(/\S+/g)) tokens.push({ start: match.index, end: match.index + match[0].length });
  let at = tokens.findIndex((token) => offset < token.end);
  if (at === -1) at = tokens.length - 1;
  const word = (index: number) => text.slice(tokens[index].start, tokens[index].end);
  const range = (from: number, to: number) => {
    const words: string[] = [];
    for (let index = Math.max(from, 0); index < Math.min(to, tokens.length); index += 1) words.push(word(index));
    return words;
  };

  // The clicked word's span on the page, widened on each side by its own
  // width, or three line heights for a short word: a cell's other lines are
  // centred, not aligned with it.
  const perChar = hit.str.length > 0 ? hit.width / hit.str.length : 0;
  const left = hit.x + Math.max(tokens[at].start - hitStart, 0) * perChar;
  const right = hit.x + Math.min(tokens[at].end - hitStart, hit.str.length) * perChar;
  const widen = Math.max(right - left, hit.height * 3);
  const span = { left: left - widen, right: right + widen };
  return {
    word: word(at),
    before: range(at - CONTEXT, at),
    after: range(at + 1, at + 1 + CONTEXT),
    above: wordsBeside(runs, hit, span, -1),
    below: wordsBeside(runs, hit, span, 1),
  };
}

/**
 * Lowercase letters and digits, accents and punctuation gone, words split on
 * the rest. A sign right before a number stays with it: -1/-1 and +1/+1 are
 * different table rows.
 */
function normalise(text: string): string[] {
  return (
    text
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/[\u2010-\u2013\u2212]/g, "-")
      .toLowerCase()
      .match(/(?:(?<![\p{L}\p{N}])[+-](?=\p{N}))?[\p{L}\p{N}]+/gu) ?? []
  );
}

/**
 * A source line's words, as printed: no comment, no link address, no command
 * names or labels. A glyph's `:name:` leaves its name, as its run on the page
 * does.
 */
function sourceWords(line: string): string[] {
  return normalise(line.replace(/#link\("[^"]*"\)/g, " ").replace(/#[\w.-]+|<[\w-]+>/g, " "));
}

/** The length of the longest common subsequence of two word lists. */
function common(a: string[], b: string[]): number {
  let row = new Array<number>(b.length + 1).fill(0);
  for (const word of a) {
    const next = [0];
    for (let index = 0; index < b.length; index += 1) {
      next.push(word === b[index] ? row[index] + 1 : Math.max(row[index + 1], next[index]));
    }
    row = next;
  }
  return row[b.length];
}

/**
 * How well a source line holds the clicked word. Its parts (-1/-1 is two)
 * side by side and whole score most; the last as the start of a longer word
 * a little less, since Typst may have hyphenated it at the line's end; the parts
 * apart, least.
 *
 * @returns 0 when a part is missing
 */
function ownScore(words: string[], target: string[]): number {
  const last = target.length - 1;
  let best = 0;
  for (let at = 0; at + target.length <= words.length; at += 1) {
    const exact = target.every((part, index) => words[at + index] === part);
    const prefix = target.every((part, index) =>
      index === last ? words[at + index].startsWith(part) : words[at + index] === part,
    );
    if (exact) return 2 * target.length;
    if (prefix) best = 2 * target.length - 1;
  }
  if (best > 0) return best;
  return target.every((part) => words.some((word) => word.startsWith(part))) ? target.length : 0;
}

/**
 * How many of the clicked word's neighbours sit right next to it in a source
 * line, at its best place there: counted outward on each side until one
 * differs or the line ends. Source words absent from the PDF's line, like an
 * icon's name between two numbers, are left out first.
 *
 * @param words the source line's words
 * @param target the clicked word's parts
 * @param before the words left of it, nearest last
 * @param after the words right of it, nearest first
 */
function aligned(words: string[], target: string[], before: string[], after: string[]): number {
  const shown = new Set([...before, ...after, ...target]);
  const kept = words.filter((word) => shown.has(word) || target.some((part) => word.startsWith(part)));
  let best = 0;
  for (let at = 0; at + target.length <= kept.length; at += 1) {
    if (!target.every((part, index) => kept[at + index].startsWith(part))) continue;
    let left = 0;
    while (left < before.length && kept[at - 1 - left] === before[before.length - 1 - left]) left += 1;
    let right = 0;
    while (right < after.length && kept[at + target.length + right] === after[right]) right += 1;
    best = Math.max(best, left + right);
  }
  return best;
}

/**
 * The source line that holds the clicked words best. Neighbours in place
 * around the word count; on a tie the words above, below and beside it do,
 * and then the earlier line wins.
 *
 * @param source the text the PDF was built from
 * @returns a 1-based line, or null when no line holds the clicked word
 */
export function matchLine(source: string, clicked: ClickedWords): number | null {
  const target = normalise(clicked.word);
  if (target.length === 0) return null;
  const lines = withoutComments(source).split("\n").map(sourceWords);
  const above = clicked.above.flatMap(normalise);
  const below = clicked.below.flatMap(normalise);
  const before = clicked.before.flatMap(normalise);
  const after = clicked.after.flatMap(normalise);
  const at = (index: number) => lines[index] ?? [];
  let best: number | null = null;
  let bestScore = [0, 0, 0];
  for (const [index, words] of lines.entries()) {
    const own = ownScore(words, target);
    if (own === 0) continue;
    const score = [
      own + aligned(words, target, before, after),
      common(above, [...at(index - 1), ...words]) + common(below, [...words, ...at(index + 1)]),
      common(before, at(index - 1)) + common(after, at(index + 1)),
    ];
    const first = score.findIndex((value, i) => value !== bestScore[i]);
    if (first >= 0 && score[first] > bestScore[first]) {
      best = index + 1;
      bestScore = score;
    }
  }
  return best;
}

/**
 * The source line behind a point on a page.
 *
 * @param runs the page's text runs
 * @param point in PDF points from the page's top-left
 * @returns a 1-based line, or null when the point names none
 */
export function sourceLine(source: string, runs: TextRun[], point: { x: number; y: number }): number | null {
  const clicked = wordsAt(runs, point);
  return clicked ? matchLine(source, clicked) : null;
}
