// The phrasebook: the wording the book's finished scenarios use for their
// rules. web/phrasebook-index.ts extracts it from the sources when the app is
// built; the dialog searches it.

import { categoryOfPath } from "./scenario-name.ts";
import { SCENARIO_TEXT } from "./scenario-text/index.ts";
import { headerArgument, markupToText, withoutComments } from "./typst-source.ts";

/** A scenario that words a rule this way. */
export interface PhraseSource {
  title: string;
  path: string;
}

/** One list item or short paragraph of a rules section. */
export interface Phrase {
  /** Typst source ready to insert, with no indentation; a list item starts with "- " */
  text: string;
  /** whether the text is a list item */
  item: boolean;
  /**
   * the `==` heading it stands under, or "Starting Units" for a line of that
   * list, in the scenario's language, spelled the same way across scenarios
   */
  section: string;
  /** whether it is a line of the Starting Units list, which stands under a label and not a heading */
  units?: true;
  /** other ways the translations write that heading */
  spellings?: string[];
  scenarios: PhraseSource[];
}

/** A piece of a phrase as the dialog draws it. */
export type Run = { glyph: string } | { text: string; bold: boolean; italic: boolean } | { break: true };

/** Sections that hold flavor text rather than rules. */
const STORY_HEADING = /\bstor(y|ies)\b/i;

const TIMED_EVENTS = "Timed Events";

/** Scenarios whose Timed Events run a mechanic of their own, such as waves of enemies: of no use to another one. */
const OWN_EVENTS = new Set(["coops/close_to_enemies.typ", "coops/sentinels.typ", "coops/the_ambushed_accord.typ"]);

/** Whether a scenario's Timed Events stay out. A campaign's tell its story Round by Round. */
const eventsLeftOut = (path: string): boolean => path.startsWith("campaigns/") || OWN_EVENTS.has(path);

/** Headings that name the same section under another spelling. */
const SECTION_NAMES: Record<string, string> = { "Victory Condition": "Victory Conditions" };

const STARTING_UNITS = "Starting Units";

/** A label's words, however it is capitalized and whether a space stands before its colon, as in French. */
const labelKey = (label: string): string => label.replace(/[*:]/g, "").trim().toLowerCase();

const UNITS_LABELS = new Set(Object.values(SCENARIO_TEXT).map(({ labels }) => labelKey(labels.startingUnits)));

/** The Starting Units label that opens a line, as the line writes it without its colon; null on any other line. */
export function unitsLabel(line: string): string | null {
  const label = /^\s*\*([^*]+?)\s*:\s*\*/.exec(line)?.[1];
  return label !== undefined && UNITS_LABELS.has(labelKey(label)) ? label : null;
}

/** A longer paragraph is prose to read, not a phrase to reuse. */
const MAX_PARAGRAPH = 500;

/** Commands that wrap text in layout: the text stays, the command goes. Every other command goes whole. */
const WRAPPERS = new Set(["align", "balanced-columns", "box", "columns", "emph", "link", "pad", "strong", "text"]);

/** Commands whose statement runs to the end of the line. */
const STATEMENTS = new Set(["import", "let", "set", "show"]);

/** The offset just past the bracket that closes the one at `open`; the end of the source when none does. */
export function pastBracket(source: string, open: number): number {
  const opening = source[open];
  const close = opening === "(" ? ")" : "]";
  let depth = 0;
  for (let at = open; at < source.length; at++) {
    const char = source[at];
    if (char === "\\") at++;
    else if (opening === "(" && char === '"') {
      const string = /^"(?:[^"\\\n]|\\.)*"/.exec(source.slice(at));
      if (string) at += string[0].length - 1;
    } else if (opening === "(" && char === "[") at = pastBracket(source, at) - 1;
    else if (char === opening) depth++;
    else if (char === close && --depth === 0) return at + 1;
  }
  return source.length;
}

/** The arguments between a command's parentheses, split at their own commas. */
function argumentsOf(list: string): string[] {
  const found: string[] = [];
  let start = 0;
  for (let at = 0; at < list.length; at++) {
    const char = list[at];
    if (char === "(" || char === "[") at = pastBracket(list, at) - 1;
    else if (char === '"') at += (/^"(?:[^"\\\n]|\\.)*"/.exec(list.slice(at))?.[0].length ?? 1) - 1;
    else if (char === ",") {
      found.push(list.slice(start, at));
      start = at + 1;
    }
  }
  found.push(list.slice(start));
  return found.map((argument) => argument.trim());
}

/**
 * The content a wrapper takes between its parentheses, as in
 * `#pad(bottom: 1pt, columns(2)[…])`: a block, or another command. Named
 * arguments and plain values are layout.
 */
function wrapped(list: string): string {
  return argumentsOf(list)
    .map((argument) => {
      if (argument.startsWith("[")) return withoutCommands(argument.slice(1, pastBracket(argument, 0) - 1));
      const call = /^#?([a-zA-Z][\w.-]*)[([]/.exec(argument);
      return call ? withoutCommands(`#${argument.replace(/^#/, "")}`) : "";
    })
    .join("");
}

/** The source without its commands: a wrapper leaves its content, anything else leaves nothing. */
function withoutCommands(source: string): string {
  const command = /\\.|#([a-zA-Z][\w.-]*)(:?)/g;
  let out = "";
  let done = 0;
  for (let match = command.exec(source); match; match = command.exec(source)) {
    const name = match[1];
    if (!name) continue;
    // The book's own `#plain("2nd")` is part of the wording: it stays as written.
    if (name === "plain") continue;
    out += source.slice(done, match.index);
    let at = match.index + match[0].length;
    if (STATEMENTS.has(name)) {
      while (at < source.length && source[at] !== "\n") {
        at = source[at] === "(" || source[at] === "[" ? pastBracket(source, at) : at + 1;
      }
    } else {
      let list = "";
      if (source[at] === "(") {
        const end = pastBracket(source, at);
        list = source.slice(at + 1, end - 1);
        at = end;
      }
      const blocks: string[] = [];
      while (source[at] === "[") {
        const end = pastBracket(source, at);
        blocks.push(source.slice(at + 1, end - 1));
        at = end;
      }
      if (WRAPPERS.has(name)) out += wrapped(list) + blocks.map(withoutCommands).join("");
    }
    done = at;
    command.lastIndex = at;
  }
  return out + source.slice(done);
}

/** A heading's text as a section name: "Player setup" is "Player Setup". */
function sectionName(heading: string): string {
  const name = markupToText(heading).replace(/(^|\s)(?!and\b)\p{Ll}/gu, (start) => start.toUpperCase());
  return SECTION_NAMES[name] ?? name;
}

/** The lines without the indentation of the first one. */
function dedented(lines: string[]): string {
  const indent = lines[0].length - lines[0].trimStart().length;
  return lines
    .map((line) => line.slice(Math.min(indent, line.length - line.trimStart().length)).trimEnd())
    .join("\n")
    .trim();
}

/** The start of a list item. */
export const ITEM = /^(\s*)[-+]\s+/;
const HEADING = /^\s*(=+)\s+(.*)$/;

/** A scenario's lines without comments, commands and labels. */
function contentLines(source: string): string[] {
  return withoutCommands(withoutComments(source))
    .replace(/(?<!\\)<[A-Za-z][\w:.-]*>/g, "")
    .split("\n");
}

/** The heading a line holds when it starts a section, else null. A deeper heading only splits one. */
export function sectionHeading(line: string): string | null {
  const heading = HEADING.exec(line);
  return heading && heading[1].length <= 2 ? markupToText(heading[2]) : null;
}

/** What two headings of one section have in common, however they are capitalized. */
export function sectionKey(heading: string): string {
  return sectionName(heading).replace(/\s+/g, " ").trim().toLowerCase();
}

/** The text of each heading that starts a section, in order. A deeper heading splits one and does not count. */
function sectionHeadings(lines: string[]): string[] {
  return lines.flatMap((line) => {
    const heading = HEADING.exec(line);
    return heading && heading[1].length <= 2 ? [heading[2]] : [];
  });
}

/** A phrase of one scenario, with the label over it as that scenario writes it. */
type Extracted = Omit<Phrase, "scenarios"> & { label?: string };

/** The phrases of one scenario's rules sections, in source order. A list item keeps the items nested in it. */
export function extractPhrases(source: string): Omit<Phrase, "scenarios">[] {
  const lines = contentLines(source);
  return phrasesUnder(lines, sectionHeadings(lines)).map(({ label: _, ...phrase }) => phrase);
}

/** The phrases of the lines, each under the English heading in `headings` at its own heading's place. */
function phrasesUnder(lines: string[], headings: string[]): Extracted[] {
  const phrases: Extracted[] = [];
  // The Starting Units label as written, while the lines are its list's.
  let units: string | null = null;
  // Null before the first heading, where the author, source and flavor text stand, and in a story.
  let section: string | null = null;
  let sections = 0;
  let at = 0;
  while (at < lines.length) {
    const line = lines[at];
    const heading = HEADING.exec(line);
    if (heading) {
      units = null;
      if (heading[1].length <= 2) {
        const english = headings[sections++];
        section = STORY_HEADING.test(english) ? null : sectionName(english);
      }
      at++;
      continue;
    }
    if (!line.trim()) {
      at++;
      continue;
    }
    const item = ITEM.exec(line);
    const block = [line];
    at++;
    if (item) {
      const indent = item[1].length;
      // Everything indented further belongs to the item, past a blank line too.
      for (let next = at; next < lines.length; next++) {
        if (!lines[next].trim()) continue;
        if (lines[next].length - lines[next].trimStart().length <= indent) break;
        block.push(...lines.slice(at, next + 1));
        at = next + 1;
      }
    } else {
      while (at < lines.length && lines[at].trim() && !ITEM.test(lines[at]) && !HEADING.test(lines[at])) {
        block.push(lines[at++]);
      }
    }
    // Any other text ends the list under the label.
    if (!item) units = block.length === 1 ? unitsLabel(line) : null;
    if (section === null) continue;
    let text = dedented(block);
    if (item) text = text.replace(ITEM, "- ");
    // A paragraph that is one bold or italic label, such as "*1st Round:*", words no rule.
    else if (text.length > MAX_PARAGRAPH || /^(\*[^*\n]*\*|_[^_\n]*_)$/.test(text)) continue;
    if (!/\p{L}/u.test(text)) continue;
    if (item && units !== null) {
      // An unfilled line of the template is no wording, and a period does not make one of its own.
      if (text.includes("...")) continue;
      phrases.push({ text: text.replace(/\.$/, ""), item: true, section: STARTING_UNITS, units: true, label: units });
    } else phrases.push({ text, item: item !== null, section });
  }
  return phrases;
}

/**
 * A phrase as one line for a wizard field: no list marker, since the wizard
 * adds its own, and wrapped lines and nested items joined by spaces.
 */
export function phraseLine(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(ITEM, "").trim())
    .filter(Boolean)
    .join(" ");
}

/** A scenario to take phrases from. */
export interface PhraseScenario {
  /** the English source's path */
  path: string;
  source: string;
  /** the English source, when `source` is its translation */
  english?: string;
}

/**
 * The phrases of several scenarios in one language, an identical wording in
 * one section listed once with every scenario using it. The Timed Events of a
 * campaign, and of a scenario in OWN_EVENTS, are left out. A translation has
 * the headings of its English source in the same order, so that source says
 * which section is which; one whose headings do not match adds nothing.
 */
export function mergePhrases(scenarios: PhraseScenario[]): Phrase[] {
  const merged = new Map<string, Phrase>();
  // By English section name: how often the translations spell it each way.
  const spellings = new Map<string, Map<string, number>>();
  for (const { path, source, english } of scenarios) {
    const lines = contentLines(source);
    const own = sectionHeadings(lines);
    const headings = english === undefined ? own : sectionHeadings(contentLines(english));
    if (headings.length !== own.length) continue;
    const spelled = (name: string, spelling: string): void => {
      const counts = spellings.get(name) ?? new Map<string, number>();
      spellings.set(name, counts.set(spelling, (counts.get(spelling) ?? 0) + 1));
    };
    if (english !== undefined) {
      headings.forEach((heading, index) => {
        spelled(sectionName(heading), markupToText(own[index]));
      });
    }
    const title = markupToText(headerArgument(source, "title")?.content ?? "") || path;
    let labelled = false;
    for (const { label, ...phrase } of phrasesUnder(lines, headings)) {
      if (english !== undefined && label !== undefined && !labelled) {
        labelled = true;
        spelled(STARTING_UNITS, label);
      }
      if (phrase.section === TIMED_EVENTS && eventsLeftOut(path)) continue;
      // `~` is a space that does not break: the same wording.
      const key = `${phrase.section}\n${phrase.text.replace(/[\s~]+/g, " ")}`;
      let found = merged.get(key);
      if (!found) {
        found = { ...phrase, scenarios: [] };
        merged.set(key, found);
      }
      if (!found.scenarios.some((scenario) => scenario.path === path)) found.scenarios.push({ title, path });
    }
  }
  return [...merged.values()].map((phrase) => {
    const [most, ...others] = [...(spellings.get(phrase.section) ?? [])].sort((a, b) => b[1] - a[1]);
    return most ? { ...phrase, section: most[0], spellings: others.map(([spelling]) => spelling) } : phrase;
  });
}

/** `#plain("2nd")` as it prints. */
const ORDINAL = /#plain\("([^"]*)"\)/g;

/** A glyph written with a size, as `:might-12:` is, without it. */
const unsized = (name: string): string => name.replace(/-\d+$/, "");

/** The words of a text for search. A glyph counts by its name, whole and by its parts. */
function words(text: string): string[] {
  const plain = text
    .replace(ORDINAL, "$1")
    .toLowerCase()
    .replace(/:([a-z][a-z0-9_-]*):/g, (_, name: string) => {
      const plainName = unsized(name);
      const parts = plainName.split(/[_-]/);
      return ` ${(parts.length > 1 ? [plainName, ...parts] : parts).join(" ")} `;
    })
    .replace(/[’']/g, "")
    .replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, "");
  return plain.match(/[\p{L}\p{N}]+(?:_[\p{L}\p{N}]+)*/gu) ?? [];
}

/**
 * How well a phrase matches: null when a typed word starts none of its words,
 * else [words matched only in part, distance the matches span, length].
 * Lower is better, compared in that order.
 */
function rank(phrase: Phrase, typed: string[]): number[] | null {
  const have = words(phrase.text);
  let partial = 0;
  const places: number[] = [];
  for (const word of typed) {
    let at = have.indexOf(word, places.length ? places[places.length - 1] + 1 : 0);
    if (at < 0) at = have.indexOf(word);
    if (at < 0) {
      at = have.findIndex((candidate) => candidate.startsWith(word));
      if (at < 0) return null;
      partial++;
    }
    places.push(at);
  }
  // Words met out of the typed order rank after words met in it.
  let span = 0;
  for (let i = 1; i < places.length; i++) {
    const step = places[i] - places[i - 1];
    span += step > 0 ? step - 1 : have.length - step;
  }
  return [partial, span, -phrase.scenarios.length, phrase.text.length];
}

/**
 * The phrases in which every typed word starts a word, best first. With
 * nothing typed, every phrase of the section in book order. In both cases the
 * phrases that scenarios of `category` use come first. Those that only
 * campaigns use come last, unless `category` is "campaigns".
 *
 * @param section a section name, or "" for every section
 * @param category a scenario folder such as "coops", or null for no preference
 */
export function searchPhrases(
  phrases: Phrase[],
  query: string,
  section = "",
  category: string | null = null,
): Phrase[] {
  const place = ({ scenarios }: Phrase): number => {
    const folders = scenarios.map(({ path }) => categoryOfPath(path));
    if (category !== null && folders.includes(category)) return 0;
    return folders.every((folder) => folder === "campaigns") ? 2 : 1;
  };
  // The sort is stable: the order of the matches holds within each group.
  return matchingPhrases(phrases, query, section).sort((a, b) => place(a) - place(b));
}

/** The phrases that match, before their scenarios' category counts. */
function matchingPhrases(phrases: Phrase[], query: string, section: string): Phrase[] {
  const inSection = phrases.filter((phrase) => !section || phrase.section === section);
  const typed = words(query.replace(/:/g, " "));
  if (!typed.length) return inSection;
  const ranked: { phrase: Phrase; score: number[] }[] = [];
  for (const phrase of inSection) {
    const score = rank(phrase, typed);
    if (score) ranked.push({ phrase, score });
  }
  ranked.sort((a, b) => {
    const at = a.score.findIndex((value, i) => value !== b.score[i]);
    return at < 0 ? 0 : a.score[at] - b.score[at];
  });
  return ranked.map((entry) => entry.phrase);
}

/** The section names with a phrase, the most used first. */
export function phraseSections(phrases: Phrase[]): string[] {
  const counts = new Map<string, number>();
  for (const { section } of phrases) counts.set(section, (counts.get(section) ?? 0) + 1);
  return [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b));
}

const TOKEN = /:([a-z][a-z0-9_-]*):|\\(\n|.)?|\n\s*([-+]\s+)?|---|--|~|\*|_|\s+|[^:\\\n~*_\s-]+|./gy;

/** A phrase's markup as the dialog draws it: bold, italic, glyphs and the lines of nested items. */
export function phraseRuns(text: string): Run[] {
  const runs: Run[] = [];
  let bold = false;
  let italic = false;
  const add = (piece: string): void => {
    const last = runs.at(-1);
    if (last && "text" in last && last.bold === bold && last.italic === italic) last.text += piece;
    else runs.push({ text: piece, bold, italic });
  };
  for (const match of text.replace(/^- /, "").replace(ORDINAL, "$1").matchAll(TOKEN)) {
    const [token, glyph, escaped, marker] = match;
    if (glyph) runs.push({ glyph: unsized(glyph) });
    else if (token === "*") bold = !bold;
    else if (token === "_") italic = !italic;
    else if (token.startsWith("\\")) {
      if (escaped === undefined || escaped === "\n" || escaped === " ") runs.push({ break: true });
      else add(escaped);
    } else if (token.startsWith("\n")) {
      // A nested item takes its own line; a wrapped sentence runs on.
      if (marker) {
        runs.push({ break: true });
        add("• ");
      } else add(" ");
    } else if (token === "---") add("\u2014");
    else if (token === "--") add("\u2013");
    else if (token === "~") add("\u00a0");
    else if (/^\s+$/.test(token)) add(" ");
    else add(token);
  }
  return runs;
}
