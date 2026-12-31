// The .typ rules of .github/workflows/lint-files.yaml, for the editor. Every
// rule gives the verdict CI gives on the same line, and a fix for it. CI reads
// line by line with `grep -P` in a UTF-8 locale, so each rule does the same.

import type { Finding, TextChange } from "./finding.ts";

/** The words of the book that CI wants capitalized. */
const BOOK_TERMS = [
  "card",
  "cube",
  "deck",
  "faction",
  "field",
  "grail",
  "hero",
  "level",
  "obelisk",
  "round",
  "scenario",
  "tile",
  "unit",
];

/** grep's `\s` in a UTF-8 locale. JavaScript's `\s` differs: it takes U+FEFF too. */
const SPACE = "[\\t-\\r\\p{Z}]";
const TRAILING_SPACE = new RegExp(`${SPACE}+$`, "u");

/** What may stand between the two words of a term: whitespace, or Typst's hard space. */
const GAP = `(?:${SPACE}|~)+`;
/** "attack die" or "attack dice" with either word, or both, in lower case. */
const ATTACK_DIE = `(?:attack${GAP}[Dd]|Attack${GAP}d)(?:ie|ice)`;

/** A book term after whitespace, in any plural, that no bracket follows: `tile(` is a command. */
const UNCAPITALIZED = new RegExp(
  `(?<=${SPACE})(?:(?:${BOOK_TERMS.join("|")})(?:s|es)?|${ATTACK_DIE})(?![\\p{L}\\p{M}\\p{N}\\p{Pc}])(?!\\()`,
  "gu",
);
/** The first letter of a word of a term, when it is in lower case. */
const LOWER_INITIAL = /(?<![a-z])[a-z]/gi;
/** Lines of code, which CI does not read for capitals. */
const CODE_LINE = /^#(?:let|if|import) /;
/** CI takes these only at the very end of a line. */
const NO_CAPS = "// no-check-caps";
const NO_HARD_SPACE = "// no-check-hard-space";

const NUMBER_SPACE_GLYPH = /(?<=[0-9]) (?=:[a-z][a-z0-9_-]*:)/g;
const ROMAN_HYPHEN = /(?<=\([IVX]+)-(?=[IVX]+\))/g;

function finding(
  rule: string,
  message: string,
  label: string,
  at: [number, number],
  ...changes: TextChange[]
): Finding {
  return { from: at[0], to: at[1], severity: "error", rule, message, fix: { label, changes } };
}

/** The findings of one line, which starts at `start` in the source. */
function lintLine(line: string, start: number): Finding[] {
  const found: Finding[] = [];
  const trailing = TRAILING_SPACE.exec(line);

  for (const tab of line.matchAll(/\t+/g)) {
    const from = start + tab.index;
    const to = from + tab[0].length;
    // At the end of a line, spaces in place of the tab would only trail.
    const insert = trailing && tab.index >= trailing.index ? "" : "  ".repeat(tab[0].length);
    found.push(
      finding("tabs", "The book uses no tabs. Use spaces.", "Replace with spaces", [from, to], { from, to, insert }),
    );
  }

  if (trailing) {
    const from = start + trailing.index;
    const to = start + line.length;
    found.push(
      finding("trailing-whitespace", "Remove the space at the end of the line.", "Remove", [from, to], {
        from,
        to,
        insert: "",
      }),
    );
  }

  if (!line.endsWith(NO_CAPS) && !CODE_LINE.test(line)) {
    for (const term of line.matchAll(UNCAPITALIZED)) {
      const from = start + term.index;
      const word = term[0];
      // One change for each letter: what stands between two words stays.
      const changes = [...word.matchAll(LOWER_INITIAL)]
        .filter(([letter]) => letter !== letter.toUpperCase())
        .map((match) => ({ from: from + match.index, to: from + match.index + 1, insert: match[0].toUpperCase() }));
      const fixedWord = word.replace(LOWER_INITIAL, (letter) => letter.toUpperCase());
      found.push(
        finding(
          "book-caps",
          `"${word}" is a book term. Write it with a capital letter.`,
          `Write "${fixedWord}"`,
          [from, from + word.length],
          ...changes,
        ),
      );
    }
  }

  if (!line.endsWith(NO_HARD_SPACE)) {
    for (const space of line.matchAll(NUMBER_SPACE_GLYPH)) {
      const from = start + space.index;
      // Underline the number and the glyph with it: one space is hard to see.
      const glyph = /^ :[a-z][a-z0-9_-]*:/.exec(line.slice(space.index)) as RegExpExecArray;
      found.push(
        finding(
          "hard-space",
          "Use ~ between a number and an icon, so a line cannot break between them.",
          "Use ~",
          [from - 1, from + glyph[0].length],
          { from, to: from + 1, insert: "~" },
        ),
      );
    }
  }

  for (const hyphen of line.matchAll(ROMAN_HYPHEN)) {
    const from = start + hyphen.index;
    found.push(
      finding("roman-range", "Write a range of Roman numbers with --, as in (IV--V).", "Use --", [from, from + 1], {
        from,
        to: from + 1,
        insert: "--",
      }),
    );
  }

  return found;
}

/** What the pull request's lint check would report on this Typst source, in text order. */
export function lintBook(source: string): Finding[] {
  const found: Finding[] = [];
  let start = 0;
  for (const line of source.split("\n")) {
    found.push(...lintLine(line, start));
    start += line.length + 1;
  }
  if (source !== "" && !source.endsWith("\n")) {
    const end = source.length;
    // The last character carries the mark: an empty range is hard to point at.
    const last = [...source.slice(-2)].at(-1) as string;
    found.push(
      finding("final-newline", "The file must end with a new line.", "Add a new line", [end - last.length, end], {
        from: end,
        to: end,
        insert: "\n",
      }),
    );
  }
  return found.sort((a, b) => a.from - b.from || a.to - b.to);
}
