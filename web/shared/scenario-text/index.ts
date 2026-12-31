// The book's wording by language. See types.ts for what each entry is.

import type { Language } from "../languages.ts";
import { cs } from "./cs.ts";
import { de } from "./de.ts";
import { en } from "./en.ts";
import { fr } from "./fr.ts";
import { pl } from "./pl.ts";
import { ru } from "./ru.ts";
import type { ScenarioText } from "./types.ts";

export type { ScenarioText, TemplateAnchors, Terrain, TileAmount, TileKind, TileTerrains } from "./types.ts";

export const SCENARIO_TEXT: Readonly<Record<Language, ScenarioText>> = { en, pl, cs, fr, de, ru };

export type TemplateName = "default" | "campaign" | "wizard";

/** A template's repository path: English in templates/, the rest one folder down. */
export function templatePath(name: TemplateName, language: Language): string {
  return language === "en" ? `templates/${name}.typ` : `templates/${language}/${name}.typ`;
}
