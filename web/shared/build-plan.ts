// Pure logic around the Typst build: which scenarios the two books hold, what
// to compile, and how to read what the compiler answers. No DOM, no engine.

import { sanitizeFilename } from "./dom-strings.ts";
import { type Language, parseTranslatedPath, translatedPath } from "./languages.ts";
import { isScenarioFile } from "./scenario-name.ts";
import { escapeMarkup, headerArgument, markupToText, withHeaderArgument, withoutComments } from "./typst-source.ts";

/** The book's fonts, under assets/fonts/, which the compiler gets and nothing else. */
export const FONT_FILES: readonly string[] = [
  "LiberationSerif-Bold.ttf",
  "LiberationSerif-BoldItalic.ttf",
  "LiberationSerif-Italic.ttf",
  "LiberationSerif-Regular.ttf",
  "ccicons.otf",
  "lmroman10-bold.otf",
  "lmroman10-bolditalic.otf",
  "lmroman10-italic.otf",
  "lmroman10-regular.otf",
  "lmroman12-bold.otf",
  "lmroman12-italic.otf",
  "lmroman12-regular.otf",
  "lmroman17-regular.otf",
  "lmroman8-bold.otf",
];

/** A file that lists one book's scenarios, in book order. */
export interface BookFile {
  path: string;
  book: "mission" | "draft";
}

export const BOOK_FILES: readonly BookFile[] = [
  { path: "main.typ", book: "mission" },
  { path: "draft-scenarios/drafts.typ", book: "draft" },
];

/**
 * The scenarios a book file adds with `#add("...")`. Its other parts, such as
 * the sections, are not scenarios and are left out.
 *
 * @returns repository paths with their directories, in book order
 */
export function parseBook(source: string): { path: string; dir: string }[] {
  const scenarios: { path: string; dir: string }[] = [];
  for (const [, name] of withoutComments(source).matchAll(/#add\("([^"]+)"\)/g)) {
    const path = `${name}.typ`;
    if (isScenarioFile(path)) scenarios.push({ path, dir: name.slice(0, name.lastIndexOf("/")) });
  }
  return scenarios;
}

/**
 * The kind and title a scenario's header gives, as plain text.
 *
 * @returns null when the source declares neither
 */
export function scenarioHeading(source: string): { kind: string; title: string } | null {
  const title = headerArgument(source, "title");
  if (!title) return null;
  const kind = headerArgument(source, "type");
  return { kind: kind ? markupToText(kind.content) : "", title: markupToText(title.content) };
}

/**
 * Puts a contributor's own name into the header's title, and into the header's
 * label, which `#link()` uses: the file name with `-` for `_`. The label is the
 * one after the first line that starts with `)` below the title; a header
 * without one gets none.
 *
 * @returns the source unchanged when it declares no title
 */
export function withScenarioTitle(source: string, title: string): string {
  const titled = withHeaderArgument(source, "title", escapeMarkup(title));
  const argument = headerArgument(titled, "title");
  if (!argument) return source;
  const close = /^\)[ \t]*/gm;
  close.lastIndex = argument.to;
  const code = withoutComments(titled);
  if (!close.exec(code)) return titled;
  const label = /<[\w.:-]+>/y;
  label.lastIndex = close.lastIndex;
  if (!label.exec(code)) return titled;
  const name = sanitizeFilename(title).replace(/_/g, "-");
  return `${titled.slice(0, close.lastIndex)}<${name}>${titled.slice(label.lastIndex)}`;
}

/** What to hand the compiler for one scenario. */
export interface BuildPlan {
  /** the book file to compile, from the repository root */
  main: string;
  /** the values of `sys.inputs` */
  inputs: Record<string, string>;
  /** the repository path the compiler reads the scenario from */
  source: string;
}

/**
 * The same choice tools/build.sh makes for one scenario. A translated path
 * names its own language; else `language` is the one the scenario is written
 * in, and the compiler then reads it from the translated path.
 */
export function planBuild(path: string, language: Language = "en"): BuildPlan {
  const named = parseTranslatedPath(path);
  const lang = named.language === "en" ? language : named.language;
  return {
    main: named.path.startsWith("draft-scenarios/") ? "draft-scenarios/drafts.typ" : "main.typ",
    inputs: { lang, scenario: named.path.replace(/\.typ$/, "") },
    source: translatedPath(named.path, lang),
  };
}

/** One message from the compiler. */
export interface Diagnostic {
  /** from the repository root, with a leading slash */
  path: string;
  /** "line:column-line:column", both counted from 0 */
  range: string;
  severity: string;
  message: string;
}

/** Where in the scenario the first error is: a 1-based line and a column range within it. */
export interface ErrorSpot {
  line: number;
  /** 0-based column where the range starts */
  from: number;
  /** 0-based column where the range ends, exclusive */
  to: number;
}

const RANGE = /^(\d+):(\d+)-(\d+):(\d+)$/;

/** The diagnostics, with those at `source` placed at `path`: the file the contributor has open. */
export function atScenarioPath(diagnostics: readonly Diagnostic[], source: string, path: string): Diagnostic[] {
  return diagnostics.map((d) => (d.path === `/${source}` ? { ...d, path: `/${path}` } : d));
}

/** A diagnostic as one line, "file:line: message". */
function describe({ path, range, message }: Diagnostic): string {
  const at = RANGE.exec(range);
  const place = [path.replace(/^\//, ""), at ? Number(at[1]) + 1 : ""].filter(Boolean).join(":");
  return place ? `${place}: ${message}` : message;
}

/** The first error, as the panel shows it, or null. */
export function firstError(diagnostics: readonly Diagnostic[]): string | null {
  const error = diagnostics.find((d) => d.severity === "error");
  return error ? describe(error) : null;
}

/** Every diagnostic, one per line. */
export function diagnosticsLog(diagnostics: readonly Diagnostic[]): string {
  return diagnostics.map((d) => `${d.severity}: ${describe(d)}`).join("\n");
}

/**
 * The spot in the scenario behind the first error: the error's own place, or,
 * for an error inside the book's shared files, the call in the scenario that
 * led there. Null when the compiler names no line of the scenario.
 *
 * @param scenarioPath repository path of the scenario
 * @param source the scenario's text, as built
 */
export function errorSpot(diagnostics: readonly Diagnostic[], scenarioPath: string, source: string): ErrorSpot | null {
  const start = diagnostics.findIndex((d) => d.severity === "error");
  if (start < 0) return null;
  // The error's trace follows it, up to the next error.
  for (let index = start; index < diagnostics.length; index++) {
    const d = diagnostics[index];
    if (index > start && d.severity === "error") break;
    const at = RANGE.exec(d.range);
    if (!at || d.path !== `/${scenarioPath}`) continue;
    const [fromLine, fromColumn, toLine, toColumn] = at.slice(1).map(Number);
    const text = source.split("\n")[fromLine];
    if (text === undefined) return null;
    const from = Math.min(fromColumn, text.length);
    const to = toLine === fromLine ? Math.min(toColumn, text.length) : text.trimEnd().length;
    return { line: fromLine + 1, from, to: Math.max(from, to) };
  }
  return null;
}

/** The status line after a successful build. */
export function builtStatus(pages: number, seconds: number): string {
  return `Built ${pages} ${pages === 1 ? "page" : "pages"} in ${seconds}s.`;
}

/** Whether a path is a scenario from before the book moved to Typst: it opens and downloads, but does not build. */
export function isLatexDraft(path: string | null): boolean {
  return path?.endsWith(".tex") ?? false;
}
