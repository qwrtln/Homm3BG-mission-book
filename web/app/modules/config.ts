import { LANGUAGE_CODES, type Language } from "../../shared/languages.ts";
import { templatePath } from "../../shared/scenario-text/index.ts";

// REPO only ever resolves on this page, never inside the worker, so a plain relative path is safe.
export const REPO = "../repo";

/**
 * The map editor contributors draw and export their map images in.
 *
 * For now this is qwrtln's fork, which is ahead of the original. To go back,
 * put in "https://zedero.github.io/homm3boardgame/".
 */
export const MAP_EDITOR_URL = "https://qwrtln.github.io/homm3boardgame/";

// Each template is itself a scenario, so it builds like one.
export const TEMPLATES: Record<"scenario" | "campaign", { path: string; title: string }> = {
  scenario: { path: "templates/default.typ", title: "Blank scenario" },
  campaign: { path: "templates/campaign.typ", title: "Blank Campaign scenario" },
};

export type BlankKind = keyof typeof TEMPLATES;

export interface BlankTemplate {
  path: string;
  title: string;
  language: Language;
}

/** The blank template of one kind in one language. Its title is the app's own, so always English. */
export function blankTemplate(kind: BlankKind, language: Language): BlankTemplate {
  const path = templatePath(kind === "campaign" ? "campaign" : "default", language);
  return { path, title: TEMPLATES[kind].title, language };
}

export const BLANK_TEMPLATES: readonly BlankTemplate[] = LANGUAGE_CODES.flatMap((language) => [
  blankTemplate("scenario", language),
  blankTemplate("campaign", language),
]);

// Different grouping than scenarioHeading's "kind" (prose, not a stable category).
export const CATEGORY_LABELS: Record<string, string> = {
  coops: "Coop",
  clash: "Clash",
  campaigns: "Campaign",
  alliances: "Alliance",
};
export const CATEGORY_ORDER: string[] = ["Coop", "Clash", "Campaign", "Alliance"];
