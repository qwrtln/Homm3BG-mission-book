// The rules for when a pull request may be opened. Kept free of the DOM so the
// dialog and the submit handler read one definition, and the rules can be
// tested on their own.

import type { Language } from "./languages.ts";
import type { Baseline } from "./unsaved.ts";

/** Why a pull request cannot be opened yet. The book takes English only, so "language" stays until the text changes. */
export type Blocker = "language" | "unsaved" | "unbuilt" | "building";

/**
 * Whether the scenario must be saved and built before its pull request opens.
 * An in-place edit need not be, and a .tex draft cannot be built here. Project
 * members and outside contributors get the same rule.
 */
export function mustBeBuilt({ mode, latex = false }: { mode: "new" | "edit"; latex?: boolean }): boolean {
  return mode === "new" && !latex;
}

/**
 * What keeps the scenario from being submitted right now.
 *
 * @param state language: what the text is written in; clean: the last saved copy;
 *   built: the fingerprint of the last successful build
 * @returns "language" alone, as nothing else helps then; else in the order
 *   unsaved, unbuilt, building; empty when nothing blocks
 */
export function submitBlockers({
  language = "en",
  dirty,
  building,
  clean,
  built,
}: {
  language?: Language;
  dirty: boolean;
  building: boolean;
  clean: Baseline | null;
  built: { text: string; uploads: string } | null;
}): Blocker[] {
  if (language !== "en") return ["language"];
  const blockers: Blocker[] = [];
  if (dirty) blockers.push("unsaved");
  const builtMatchesSaved =
    built !== null &&
    clean !== null &&
    clean.text !== null &&
    built.text === clean.text &&
    built.uploads === clean.uploads;
  if (!builtMatchesSaved) blockers.push("unbuilt");
  if (building) blockers.push("building");
  return blockers;
}
