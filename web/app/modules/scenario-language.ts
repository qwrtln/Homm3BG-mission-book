// The welcome screen's "Scenario language": which scenarios the picker lists,
// which blank templates it opens and what the wizard writes.

import { isLanguage, type Language } from "../../shared/languages.ts";
import { store } from "../store.ts";
import { loadTranslatedEntries } from "./entries.ts";
import { isTemplatePath, pickBlank } from "./picker.ts";
import { relanguageWizard } from "./wizard.ts";

export const LANGUAGE_KEY = "wasm-scenario-builder:scenario-language";

/**
 * A blank pick is picked again in the new language. A picked scenario is
 * dropped, as the new list may not have it.
 */
function settlePendingPick(): void {
  const { pendingPath, chosenCategory } = store.getState();
  store.setState({ pickerError: null });
  if (!pendingPath) return;
  if (isTemplatePath(pendingPath) && chosenCategory) pickBlank(chosenCategory);
  else store.setState({ pendingPath: null, pendingTitle: "", chosenCategory: null });
}

/** Switches the language new scenarios start in, and remembers it. */
export function chooseScenarioLanguage(language: Language): void {
  const from = store.getState().scenarioLanguage;
  if (from === language) return;
  store.setState({ scenarioLanguage: language });
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Private mode or blocked storage: the choice just does not persist.
  }
  void loadTranslatedEntries(language);
  relanguageWizard(from, language);
  settlePendingPick();
}

/** Restores the saved language. */
export function initScenarioLanguage(): void {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LANGUAGE_KEY);
  } catch {
    // blocked storage: English
  }
  if (isLanguage(saved)) chooseScenarioLanguage(saved);
}
