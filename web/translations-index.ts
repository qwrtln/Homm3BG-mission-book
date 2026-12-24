// Which scenarios of the Mission Book are fully translated, from the .po
// files. vite.config.ts builds the list into the app as virtual:translations.

import { readFileSync } from "node:fs";
import { basename, join } from "node:path";

/** The Mission Book's scenario folders, as po4a.cfg lists their files. */
const SCENARIO_LINE = /^\[type:\s*typst\]\s+((?:clash|coops|campaigns)\/\S+\.typ)\s/gm;

/** One keyword line of a .po file, or a line that continues its string. */
const PO_LINE = /^(?:(msgctxt|msgid|msgid_plural|msgstr(?:\[\d+\])?)\s+)?"(.*)"\s*$/;

/** One entry of a .po file; the strings keep their escapes, as only emptiness matters. */
interface Entry {
  fuzzy: boolean;
  /** by keyword: "msgid", "msgstr", "msgstr[0]" and so on */
  strings: Map<string, string>;
}

/** The entries of a .po file. Obsolete ones, commented out with #~, are not among them. */
function entries(po: string): Entry[] {
  return po.split(/\r?\n[ \t]*\r?\n/).map((block) => {
    const entry: Entry = { fuzzy: false, strings: new Map() };
    let keyword = "";
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("#,")) entry.fuzzy ||= /\bfuzzy\b/.test(line);
      const match = PO_LINE.exec(line);
      if (!match) continue;
      keyword = match[1] ?? keyword;
      entry.strings.set(keyword, (entry.strings.get(keyword) ?? "") + match[2]);
    }
    return entry;
  });
}

/** Whether a .po file has no fuzzy and no untranslated string. */
export function isComplete(po: string): boolean {
  return entries(po).every(({ fuzzy, strings }) => {
    // The header's msgid is empty, and a block of comments has none.
    if (!strings.get("msgid") && !strings.has("msgctxt")) return true;
    const translations = [...strings].filter(([keyword]) => keyword.startsWith("msgstr"));
    return !fuzzy && translations.length > 0 && translations.every(([, text]) => text !== "");
  });
}

/**
 * The English paths of the fully translated scenarios, by language, read from
 * a checkout of the repository.
 *
 * @param root the repository root
 */
export function translatedScenarios(root: string): Record<string, string[]> {
  const config = readFileSync(join(root, "po4a.cfg"), "utf8");
  const languages = /^\[po4a_langs\](.*)$/m.exec(config)?.[1].trim().split(/\s+/) ?? [];
  const paths = [...config.matchAll(SCENARIO_LINE)].map(([, path]) => path);
  return Object.fromEntries(
    languages.map((language) => [
      language,
      paths.filter((path) => {
        try {
          return isComplete(readFileSync(join(root, "translations", basename(path), `${language}.po`), "utf8"));
        } catch {
          return false; // no .po file yet
        }
      }),
    ]),
  );
}
