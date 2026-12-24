// The languages a scenario can be written in, how its source names its own,
// and where the repository keeps a translated copy. English has no marker.

import { withoutComments } from "./typst-source.ts";

export const LANGUAGE_CODES = ["en", "pl", "cs", "fr", "de", "ru"] as const;

export type Language = (typeof LANGUAGE_CODES)[number];

/** Each language's own name for itself, as the welcome screen lists it. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  en: "English",
  pl: "Polski",
  cs: "Čeština",
  fr: "Français",
  de: "Deutsch",
  ru: "Русский",
};

export function isLanguage(value: unknown): value is Language {
  return LANGUAGE_CODES.includes(value as Language);
}

/** The line under the import that names a scenario's language; Typst hyphenates by it too. */
const MARKER = /^#set text\(lang: "([a-z]{2})"\)[ \t]*$/m;
const IMPORT = /^#import "\/lib\/book\.typ": \*[ \t]*$/m;

/** The language a scenario's source names; English when it names none the book knows. */
export function scenarioLanguage(source: string): Language {
  const code = MARKER.exec(withoutComments(source))?.[1];
  return isLanguage(code) ? code : "en";
}

/** The source, naming `language` as its own. English drops the marker. */
export function withScenarioLanguage(source: string, language: Language): string {
  if (scenarioLanguage(source) === language) return source;
  const code = withoutComments(source);
  const line = `#set text(lang: "${language}")`;
  const marker = MARKER.exec(code);
  if (marker) {
    const end = marker.index + marker[0].length;
    if (language !== "en") return source.slice(0, marker.index) + line + source.slice(end);
    return source.slice(0, marker.index) + source.slice(end).replace(/^\n{1,2}/, "");
  }
  const at = IMPORT.exec(code);
  if (!at) return `${line}\n\n${source}`;
  const end = at.index + at[0].length;
  return `${source.slice(0, end)}\n\n${line}${source.slice(end)}`;
}

/**
 * Where the book reads a scenario in a language, as translated() in
 * lib/book.typ has it: "clash/x.typ" in Polish is "clash/translated/pl/x.typ".
 */
export function translatedPath(path: string, language: Language): string {
  if (language === "en") return path;
  const cut = path.lastIndexOf("/") + 1;
  return `${path.slice(0, cut)}translated/${language}/${path.slice(cut)}`;
}

/** The English path and the language behind any scenario path: translatedPath, undone. */
export function parseTranslatedPath(path: string): { path: string; language: Language } {
  const match = /^(.+\/)translated\/([a-z]{2})\/([^/]+)$/.exec(path);
  if (!match || !isLanguage(match[2])) return { path, language: "en" };
  return { path: match[1] + match[3], language: match[2] };
}
