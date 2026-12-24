// What changed on the pages since the last build: the two PDFs' words are
// compared in reading order, so a line that only moved is not marked.

import { changedLines } from "./line-diff.ts";
import type { TextRun } from "./page-match.ts";

/** A box on a page, in PDF points from the page's top-left. */
export interface PageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** One word and where it stands. */
interface Word {
  text: string;
  page: number;
  baseline: number;
  rect: PageRect;
  unplaced: boolean;
}

/** A word, or a letter-spaced one: pdf.js reads wide tracking as spaces, "C L A S H". */
const WORD = /(?<!\S)\S(?: \S){2,}(?!\S)|\S+/g;

/** Every word of the pages; a word's width is its share of its run's. */
function wordsOf(pages: readonly TextRun[][]): Word[] {
  return pages.flatMap((runs, index) =>
    runs.flatMap((run) => {
      const perChar = run.str.length ? run.width / run.str.length : 0;
      return [...run.str.matchAll(WORD)].map((match) => ({
        text: match[0],
        page: index + 1,
        baseline: run.y,
        unplaced: run.unplaced ?? false,
        rect: {
          left: run.x + match.index * perChar,
          top: run.y - run.height,
          width: match[0].length * perChar,
          height: run.height * 1.25,
        },
      }));
    }),
  );
}

/**
 * The places on the new pages whose words differ from the old ones, and, for
 * words removed, the word now in their place. Neighbours on one line share a box.
 *
 * @returns marks: boxes by 1-based page; unplaced: the pages with a changed glyph whose place was not read, which has no box
 */
export function changedRects(
  before: readonly TextRun[][],
  after: readonly TextRun[][],
): { marks: Map<number, PageRect[]>; unplaced: Set<number> } {
  const old = wordsOf(before);
  const now = wordsOf(after);
  const marks = new Map<number, PageRect[]>();
  const unplaced = new Set<number>();
  if (!now.length) return { marks, unplaced };
  const changed = changedLines(old.map((word) => word.text).join("\n"), now.map((word) => word.text).join("\n"));
  let previous: { index: number; word: Word; rect: PageRect } | null = null;
  for (const index of [...changed].sort((a, b) => a - b)) {
    const word = now[index - 1];
    if (!word) continue;
    if (word.unplaced) {
      unplaced.add(word.page);
      continue;
    }
    if (
      previous &&
      previous.index === index - 1 &&
      previous.word.page === word.page &&
      Math.abs(previous.word.baseline - word.baseline) < 1 &&
      word.rect.left >= previous.rect.left
    ) {
      previous.rect.width = word.rect.left + word.rect.width - previous.rect.left;
      previous.index = index;
      continue;
    }
    const rect = { ...word.rect };
    const page = marks.get(word.page);
    if (page) page.push(rect);
    else marks.set(word.page, [rect]);
    previous = { index, word, rect };
  }
  return { marks, unplaced };
}
