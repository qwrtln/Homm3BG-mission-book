// Where a phrase from the phrasebook goes in the open scenario: its own
// section, at the cursor when the cursor is there. Pure text in, offsets out,
// so tier 1 tests it without an editor.

import { ITEM, type Phrase, pastBracket, sectionHeading, sectionKey, unitsLabel } from "./phrasebook.ts";
import { withoutComments } from "./typst-source.ts";

/** An edit that puts a phrase in, and what the dialog says about it. */
export interface PhrasePlace {
  /** the heading it goes under, as the scenario writes it; null when the scenario lacks the phrase's section */
  section: string | null;
  /** the offsets the edit replaces */
  from: number;
  to: number;
  insert: string;
  /** the 1-based line the phrase then starts on */
  line: number;
}

/** A list item with the items nested in it, or a paragraph. Lines are 0-based, `end` inclusive. */
interface Block {
  start: number;
  end: number;
  item: boolean;
  indent: string;
}

interface Section {
  heading: string;
  /** the heading's line, and the last line before the next section or the end of the page's columns */
  start: number;
  end: number;
  indent: string;
  blocks: Block[];
  /** lines a command such as #map(…) takes up */
  commands: Set<number>;
}

const indentOf = (line: string): string => /^\s*/.exec(line)?.[0] ?? "";

/** The template's own stand-in for a rule that is still to be written. */
const ITEM_PLACEHOLDER = /^\s*[-+]\s+\.\.\.\s*$/;
const PLACEHOLDER = /^\s*\.\.\.\s*$/;

/** The line on which the command that starts on line `at` closes its last bracket. */
function commandEnd(code: string[], at: number): number {
  const rest = code.slice(at).join("\n");
  let past = /^\s*#[a-zA-Z][\w.-]*/.exec(rest)?.[0].length ?? 0;
  while (rest[past] === "(" || rest[past] === "[") past = pastBracket(rest, past);
  return at + rest.slice(0, past).split("\n").length - 1;
}

/** Fills in the blocks and commands of a section. */
function readBody(section: Section, code: string[]): void {
  let at = section.start + 1;
  while (at <= section.end) {
    const line = code[at];
    if (!line.trim()) {
      at++;
      continue;
    }
    const start = at;
    if (/^\s*#(?!plain\b)[a-zA-Z]/.test(line)) {
      at = Math.min(commandEnd(code, at), section.end) + 1;
      for (let covered = start; covered < at; covered++) section.commands.add(covered);
      continue;
    }
    const indent = indentOf(line);
    const item = ITEM.test(line);
    let end = at++;
    if (item) {
      // Everything indented further belongs to the item, past a blank line too.
      for (; at <= section.end; at++) {
        if (!code[at].trim()) continue;
        if (indentOf(code[at]).length <= indent.length) break;
        end = at;
      }
    } else {
      while (at <= section.end && code[at].trim() && !ITEM.test(code[at]) && !/^\s*#(?!plain\b)/.test(code[at])) {
        end = at++;
      }
    }
    section.blocks.push({ start, end, item, indent });
    at = end + 1;
  }
}

/** Whether a line is past the columns that hold a section: text further out than its heading, or their bracket. */
function leaves(line: string, heading: string): boolean {
  if (!line.trim()) return false;
  const depth = indentOf(line).length;
  return depth < heading.length || (depth === 0 && line.startsWith("]"));
}

/** The scenario's sections, in order. */
function sectionsOf(code: string[]): Section[] {
  const sections: Section[] = [];
  let open: Section | null = null;
  for (const [at, line] of code.entries()) {
    const heading = sectionHeading(line);
    if (heading !== null) {
      open = { heading, start: at, end: at, indent: indentOf(line), blocks: [], commands: new Set() };
      sections.push(open);
    } else if (open && leaves(line, open.indent)) open = null;
    else if (open) open.end = at;
  }
  for (const section of sections) readBody(section, code);
  return sections;
}

const codeLines = (source: string): string[] => withoutComments(source).split("\n");

/** The heading of the section a line is in, as the scenario writes it; null outside every section. */
export function headingAt(source: string, line: number): string | null {
  return sectionsOf(codeLines(source)).find(({ start, end }) => line >= start && line <= end)?.heading ?? null;
}

/** Whether a phrase belongs under a heading, in any spelling the book uses for its section. */
export function belongsUnder(phrase: Pick<Phrase, "section" | "spellings">, heading: string): boolean {
  const key = sectionKey(heading);
  return [phrase.section, ...(phrase.spellings ?? [])].some((name) => sectionKey(name) === key);
}

/** The Starting Units label of a scenario and the list under it. */
interface UnitsList {
  label: string;
  /** the label's line, and its indentation */
  line: number;
  indent: string;
  items: Block[];
}

function unitsList(code: string[], sections: Section[]): UnitsList | null {
  const line = code.findIndex((text) => unitsLabel(text) !== null);
  for (const { blocks } of sections) {
    const at = blocks.findIndex(({ start, end }) => line >= start && line <= end);
    if (at < 0) continue;
    const items: Block[] = [];
    for (const block of blocks.slice(at + 1)) {
      if (!block.item) break;
      items.push(block);
    }
    return { label: unitsLabel(code[line]) ?? "", line, indent: indentOf(code[line]), items };
  }
  return null;
}

/** Whether a line is the Starting Units label or in the list under it. */
export function inUnitsList(source: string, line: number): boolean {
  const code = codeLines(source);
  const list = unitsList(code, sectionsOf(code));
  return list !== null && line >= list.line && line <= (list.items.at(-1)?.end ?? list.line);
}

/** A Unit line still to be written: the template's "..." or a glyph alone. */
const isUnitPlaceholder = (line: string): boolean =>
  line.includes("...") || !/\p{L}/u.test(line.replace(/:[a-z][a-z0-9_-]*:/g, ""));

/** The last line of the run of blocks a block starts or is in: a paragraph must not part a label from its list. */
function listEnd(section: Section, block: Block): number {
  let { end } = block;
  for (const next of section.blocks) if (next.start === end + 1) end = next.end;
  return end;
}

/** The innermost list item a line is in: its last line and its indentation. */
function nestedItem(code: string[], block: Block, line: number): { after: number; indent: string } {
  let start = line;
  const own = indentOf(code[line]).length;
  if (!ITEM.test(code[line])) {
    start = block.start;
    for (let at = line - 1; at >= block.start; at--) {
      if (ITEM.test(code[at]) && indentOf(code[at]).length < own) {
        start = at;
        break;
      }
    }
  }
  const indent = indentOf(code[start]);
  let after = start;
  for (let at = start + 1; at <= block.end; at++) {
    if (!code[at].trim()) continue;
    if (indentOf(code[at]).length <= indent.length) break;
    after = at;
  }
  return { after, indent };
}

/**
 * Where a phrase goes.
 *
 * With the cursor in the phrase's section: right after the item or paragraph
 * the cursor is on, or on its blank line. Else into the section's first "..."
 * of the template, or after the section's last rule. A scenario without the
 * section takes the phrase at the cursor.
 *
 * A Starting Units line goes into the list under that label: in place of an
 * unwritten line, the cursor's first, else after the item the cursor is on or
 * after the last one.
 *
 * @param cursor the cursor's 0-based line
 */
export function phrasePlace(
  source: string,
  cursor: number,
  phrase: Pick<Phrase, "text" | "item" | "section" | "spellings" | "units">,
): PhrasePlace {
  const lines = source.split("\n");
  const code = codeLines(source);
  const sections = sectionsOf(code);
  const at = sections.find(({ start, end }) => cursor >= start && cursor <= end);
  const own = sections.filter(({ heading }) => belongsUnder(phrase, heading));
  const target = at && own.includes(at) ? at : own[0];
  const list = phrase.units ? unitsList(code, sections) : null;
  const heading = list?.label ?? target?.heading ?? null;

  const starts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  const written = (indent: string): string =>
    phrase.text
      .split("\n")
      .map((line) => (line ? indent + line : line))
      .join("\n");
  const isPlaceholder = (line: number): boolean =>
    code[line] !== undefined && (PLACEHOLDER.test(code[line]) || (phrase.item && ITEM_PLACEHOLDER.test(code[line])));

  /** Writes over whole lines: a blank one, or a placeholder. */
  const over = (line: number, indent: string): PhrasePlace => {
    const previous = lines[line - 1] ?? "";
    const next = lines[line + 1] ?? "";
    const before = !phrase.item && previous.trim() ? "\n" : "";
    const after = next.trim() && !(phrase.item && ITEM.test(next)) && !next.trim().startsWith("]") ? "\n" : "";
    return {
      section: heading,
      from: starts[line],
      to: starts[line] + lines[line].length,
      insert: before + written(indent) + after,
      line: line + 1 + before.length,
    };
  };
  const below = (line: number, indent: string): PhrasePlace => {
    if (isPlaceholder(line + 1)) return over(line + 1, indentOf(lines[line + 1]));
    const next = lines[line + 1] ?? "";
    // A list closes up, and a paragraph stands apart, also from what follows.
    const before = phrase.item ? "\n" : "\n\n";
    const after = next.trim() && !(phrase.item && ITEM.test(next)) && !next.trim().startsWith("]") ? "\n" : "";
    const end = starts[line] + lines[line].length;
    return {
      section: heading,
      from: end,
      to: end,
      insert: before + written(indent) + after,
      line: line + 1 + before.length,
    };
  };
  const atCursor = (section: Section): PhrasePlace | null => {
    if (cursor === section.start) return null;
    if (isPlaceholder(cursor)) return over(cursor, indentOf(lines[cursor]));
    if (!lines[cursor].trim() && !section.commands.has(cursor)) {
      if (isPlaceholder(cursor + 1)) return over(cursor + 1, indentOf(lines[cursor + 1]));
      return over(cursor, lines[cursor] || section.indent);
    }
    const block = section.blocks.find(({ start, end }) => cursor >= start && cursor <= end);
    if (!block) return null;
    if (!phrase.item) return below(listEnd(section, block), block.indent);
    if (!block.item) return below(block.end, block.indent);
    const { after, indent } = nestedItem(code, block, cursor);
    return below(after, indent);
  };
  const atEnd = (section: Section): PhrasePlace => {
    for (let line = section.start + 1; line <= section.end; line++) {
      if (isPlaceholder(line) && !section.commands.has(line)) return over(line, indentOf(lines[line]));
    }
    const last = section.blocks.at(-1);
    if (last) return below(last.end, last.indent);
    const under = below(section.start, section.indent);
    // The first rule stands apart from its heading.
    return phrase.item ? { ...under, insert: `\n${under.insert}`, line: under.line + 1 } : under;
  };

  if (list) {
    const on = list.items.find(({ start, end }) => cursor >= start && cursor <= end);
    if (on) {
      if (isUnitPlaceholder(code[cursor])) return over(cursor, indentOf(lines[cursor]));
      const { after, indent } = nestedItem(code, on, cursor);
      return below(after, indent);
    }
    const unwritten = list.items.find(({ start }) => isUnitPlaceholder(code[start]));
    if (unwritten) return over(unwritten.start, unwritten.indent);
    const last = list.items.at(-1);
    return last ? below(last.end, last.indent) : below(list.line, list.indent);
  }
  if (target) return (target === at && atCursor(target)) || atEnd(target);
  if (at) return atCursor(at) ?? atEnd(at);
  // Outside every section, above the text or below it, a rule would break the page.
  const last = sections.at(-1);
  if (last) return atEnd(last);
  const line = Math.min(cursor, lines.length - 1);
  return lines[line].trim() ? below(line, indentOf(lines[line])) : over(line, lines[line]);
}
