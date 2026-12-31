// The faint art a scenario fills empty space with: pictures of assets/art/,
// the book's own and the contributor's uploads. Their names, the two commands
// that show one and where each goes. Pure text in, text out, so tier 1 tests it.

import { ITEM, pastBracket } from "./phrasebook.ts";
import { withoutComments } from "./typst-source.ts";
import { fileExtension, sanitizeUploadName, withExtension } from "./upload-names.ts";

/** Where the book's art lives, and where an uploaded picture lands. */
export const ART_DIR = "assets/art/";

/** In the text, or faint behind the whole page. */
export type ArtKind = "text" | "backdrop";

/** The command that shows one picture, at the book's usual size and opacity. */
export function artCommand(kind: ArtKind, name: string): string {
  return kind === "text"
    ? `#align(center, picture("art/${name}", width: 60%, opacity: 20%))`
    : `#backdrop("art/${name}", x: 10.5cm, y: 14.85cm, width: 21cm, opacity: 7%)`;
}

/**
 * The name an upload is staged under: the wanted one made safe, with a number
 * added when `taken` has it. Case is ignored, as some file systems do.
 */
export function artName(wanted: string, taken: Iterable<string>): string {
  const extension = fileExtension(wanted);
  const stem = withExtension(sanitizeUploadName(wanted), "");
  const used = new Set([...taken].map((name) => name.toLowerCase()));
  let name = `${stem}${extension}`;
  for (let n = 2; used.has(name.toLowerCase()); n++) name = `${stem}_${n}${extension}`;
  return name;
}

/** The names that hold every word of the query. */
export function searchArt(names: readonly string[], query: string): string[] {
  const words = query
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean);
  return names.filter((name) => {
    const text = name.toLowerCase().replaceAll("_", " ");
    return words.every((word) => text.includes(word));
  });
}

/** The source with every command that names the picture `from` naming `to`. */
export function renameArt(source: string, from: string, to: string): string {
  return source.replaceAll(`"art/${from}"`, `"art/${to}"`).replaceAll(`art("${from}"`, `art("${to}"`);
}

/** Offsets of a command or block comment, `to` exclusive. */
interface Span {
  from: number;
  to: number;
  name: string;
  /** Holds running text, so a picture may stand inside it. */
  holdsText: boolean;
}

/** The commands whose content block is the page's running text. */
const TEXT_BLOCKS = ["columns", "pad", "block", "closer"];

function commandSpans(source: string): Span[] {
  const code = withoutComments(source);
  const spans: Span[] = [];
  for (const match of code.matchAll(/#([a-zA-Z][\w.-]*)(?=[([])/g)) {
    const [head, name] = match;
    let to = match.index + head.length;
    while (code[to] === "(" || code[to] === "[") to = pastBracket(code, to);
    const firstLine = code.slice(match.index, to).split("\n")[0];
    const holdsText = TEXT_BLOCKS.includes(name) && firstLine.trimEnd().endsWith("[");
    spans.push({ from: match.index, to, name, holdsText });
  }
  // The strings come first, so a "/*" in an address opens no comment.
  for (const match of source.matchAll(/"(?:[^"\\\n]|\\.)*"|(\/\*[\s\S]*?\*\/)/g)) {
    if (match[1]) spans.push({ from: match.index, to: match.index + match[1].length, name: "", holdsText: false });
  }
  return spans;
}

/** The source with a command put in, and the 1-based line it stands on. */
export interface ArtPlace {
  text: string;
  line: number;
}

const indentOf = (line: string): string => /^\s*/.exec(line)?.[0] ?? "";

/** Whether the line belongs to a list: an item, or text indented under one. */
function inList(lines: readonly string[], at: number): boolean {
  const depth = indentOf(lines[at] ?? "").length;
  for (let line = at; line >= 0 && lines[line].trim(); line--) {
    if (ITEM.test(lines[line]) && indentOf(lines[line]).length <= depth) return true;
  }
  return false;
}

/** The nearest line with text, from `at` in the direction of `step`; -1 for none. */
function textLine(lines: readonly string[], at: number, step: 1 | -1): number {
  for (let line = at; line >= 0 && line < lines.length; line += step) if (lines[line].trim()) return line;
  return -1;
}

/** Whether line `at` goes on with the paragraph or list item of the line before it. */
function runsOn(lines: readonly string[], at: number): boolean {
  const before = lines[at - 1]?.trim() ?? "";
  const line = lines[at]?.trim() ?? "";
  return before !== "" && !/^=|\[$/.test(before) && line !== "" && !/^(=|#|\]|\/[/*])/.test(line) && !ITEM.test(line);
}

/**
 * Where a command goes, on lines of its own.
 *
 * In the text: after the cursor's paragraph or list item line, or on it when it
 * is blank; below the header at least, and past any command that is no column of text.
 *
 * Behind the page: outside every bracket and list, before the block that holds
 * the cursor, so it lies under that block's first page.
 *
 * @param cursor the cursor's 0-based line
 */
export function artPlace(source: string, cursor: number, command: string, kind: ArtKind): ArtPlace {
  const lines = source.split("\n");
  if (lines.at(-1) === "") lines.pop();
  const starts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  starts.push(offset);
  const lineOf = (at: number): number => source.slice(0, at).split("\n").length - 1;

  const spans = commandSpans(source);
  const header = spans.find(({ name }) => name === "scenario");
  const top = header
    ? lineOf(header.to - 1) + 1
    : lines.map((line) => line.startsWith("#import")).lastIndexOf(true) + 1;
  const blocking = kind === "text" ? spans.filter(({ holdsText }) => !holdsText) : spans;
  /** The command that a line put before line `gap` would be inside, the outermost one. */
  const around = (gap: number): Span | undefined =>
    blocking.filter(({ from, to }) => starts[gap] > from && starts[gap] < to).sort((a, b) => a.from - b.from)[0];

  const blank = cursor < lines.length && !lines[cursor].trim();
  let gap = Math.min(blank ? cursor : cursor + 1, lines.length);

  if (kind === "text") {
    if (gap <= top) {
      const body = spans.find(({ name, holdsText }) => holdsText && name !== "");
      gap = body ? lineOf(body.to - 1) : lines.length;
    }
    // A paragraph stays whole: italics or bold can run over its lines.
    while (runsOn(lines, gap)) gap++;
    for (let span = around(gap); span; span = around(gap)) gap = lineOf(span.to - 1) + 1;
  } else {
    const span = around(gap);
    if (span) gap = lineOf(span.from);
    gap = Math.max(gap, top);
    for (;;) {
      const above = textLine(lines, gap - 1, -1);
      const below = textLine(lines, gap, 1);
      const splits =
        above >= top && below >= 0 && inList(lines, above) && (ITEM.test(lines[below]) || /^\s/.test(lines[below]));
      if (!splits) break;
      gap = above;
    }
  }

  const replaced = gap < lines.length && !lines[gap].trim() ? 1 : 0;
  const previous = lines[gap - 1] ?? "";
  const next = lines[gap + replaced] ?? "";
  const list = kind === "text" && previous.trim() !== "" && inList(lines, gap - 1);
  let indent = "";
  if (kind === "text") {
    const above = lines[textLine(lines, gap - 1, -1)] ?? "";
    const opens = above.trimEnd().endsWith("[") || ITEM.test(above);
    indent = indentOf(above) + (opens ? "  " : "");
  }
  const before = !list && previous.trim() && !previous.trimEnd().endsWith("[") ? [""] : [];
  const after = !list && next.trim() && !next.trim().startsWith("]") ? [""] : [];
  lines.splice(gap, replaced, ...before, indent + command, ...after);
  return { text: `${lines.join("\n")}${source.endsWith("\n") ? "\n" : ""}`, line: gap + before.length + 1 };
}

/** Whether a picture's pixels are gray, as the book's faint art is. Clear pixels do not count. */
export function isGray(rgba: Uint8ClampedArray): boolean {
  let seen = 0;
  let colored = 0;
  for (let at = 0; at < rgba.length; at += 4) {
    if (rgba[at + 3] < 16) continue;
    seen++;
    const [r, g, b] = [rgba[at], rgba[at + 1], rgba[at + 2]];
    if (Math.max(r, g, b) - Math.min(r, g, b) > 16) colored++;
  }
  return colored <= seen / 100;
}
