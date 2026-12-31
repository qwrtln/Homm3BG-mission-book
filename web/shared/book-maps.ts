// The book's own maps, the pictures of assets/maps/: the saved layout each one
// was drawn from, and the name a scenario's own map made from one is staged
// under. Pure text in, text out: vite.config.ts builds the pairs into the app
// and tier 1 tests them.

import { fileExtension, MAP_FILE_EXTENSION, withExtension } from "./upload-names.ts";

/** A picture's or layout's name as two are compared: no extension, case or separators. */
export const bareMapName = (name: string): string =>
  name
    .slice(0, name.length - fileExtension(name).length)
    .toLowerCase()
    .replace(/[-_.\s]/g, "");

/**
 * For each picture, the file of assets/map-files/ it was drawn in: the one of
 * the same name, however its parts are joined. Null with none, or with more
 * than one: a layout is never guessed.
 */
export function layoutPairs(images: readonly string[], files: readonly string[]): Record<string, string | null> {
  const layouts = files.filter((file) => fileExtension(file) === MAP_FILE_EXTENSION);
  return Object.fromEntries(
    images.map((image) => {
      const found = layouts.filter((layout) => bareMapName(layout) === bareMapName(image));
      return [image, found.length === 1 ? found[0] : null];
    }),
  );
}

/**
 * The name, or when `taken` has it the first free one with "_new", "_new2"…
 * put before the player counts, which parsePlayerCounts() still reads. Case is
 * ignored, as some file systems do.
 */
export function freeMapName(name: string, taken: Iterable<string>): string {
  const used = new Set([...taken].map((other) => other.toLowerCase()));
  const [, stem, players = ""] = /^(.*?)([_-]\d+(?:[-_.]\d+)*p)?$/i.exec(withExtension(name, "")) as RegExpExecArray;
  let free = name;
  for (let n = 1; used.has(free.toLowerCase()); n++)
    free = `${stem}_new${n > 1 ? n : ""}${players}${fileExtension(name)}`;
  return free;
}
