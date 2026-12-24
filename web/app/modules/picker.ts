// The welcome screen's picker logic: what is picked, and where it is filed.
// components/welcome/{PickerMain,SearchCombobox}.tsx render from
// the store fields this writes; this module holds the behavior they and the
// GitHub modules (github/*.ts) call into.

import { parseTranslatedPath } from "../../shared/languages.ts";
import { categoryOfPath } from "../../shared/scenario-name.ts";
import { store } from "../store.ts";
import { BLANK_TEMPLATES, blankTemplate } from "./config.ts";
import { warmCompiler } from "./engine.ts";
import { showPicker } from "./wizard.ts";

/**
 * @param path
 * @returns whether path names one of config.ts's BLANK_TEMPLATES rather than a real entry
 */
export function isTemplatePath(path: string): boolean {
  return BLANK_TEMPLATES.some((t) => t.path === path);
}

/**
 * Whether a blank template can be picked now. Edit mode opens an existing
 * scenario, so it has no blank templates.
 */
export function blanksAllowed(): boolean {
  return store.getState().pickerMode === "new";
}

/** Reveals the create section for a returning author. It stays open for the session. */
export function openCreate(): void {
  store.setState({ createOpen: true });
}

/**
 * Whether a pick has no place in a mode. Edit mode takes no blank template and
 * no translated copy; a new scenario takes no scenario of another language.
 */
function outOfPlace(path: string, mode: "new" | "edit"): boolean {
  const translation = parseTranslatedPath(path).language;
  if (mode === "edit") return isTemplatePath(path) || translation !== "en";
  if (isTemplatePath(path)) return false;
  const { entries, scenarioLanguage } = store.getState();
  const entry = entries.find((e) => e.path === path);
  return entry !== undefined && entry.language !== scenarioLanguage;
}

/**
 * Switches between adding a new scenario and editing an existing one. Edit
 * mode has no name step and no blank templates: the scenario keeps its own
 * name and path. Both stay on screen, greyed out, so the picker looks the
 * same in either mode.
 */
export function setPickerMode(mode: "new" | "edit"): void {
  const { pendingPath } = store.getState();
  store.setState({ pickerMode: mode, pickerError: null });
  if (mode === "edit") store.setState({ createOpen: true });
  // The wizard only starts new scenarios, so edit mode has no use for it: show
  // the picker. The start choice (components/wizard/StartChoice.tsx) stays on screen.
  if (mode === "edit") showPicker();
  store.setState({ editBranch: null });
  if (pendingPath && outOfPlace(pendingPath, mode)) {
    store.setState({ pendingPath: null, pendingTitle: "", chosenCategory: null });
  }
}

/**
 * Settles the welcome screen once membership is known: a member gets the
 * mode choice above the picker, everyone else sees nothing new.
 */
export function settleModes(isMember: boolean): void {
  store.setState({ isMember });
  setPickerMode("new");
}

/**
 * Marks a pick without fetching the source yet, and warms the compiler on it.
 *
 * @param path the entry's repository path
 * @param title what the picked row says
 * @param category the category to file under; a copy defaults to its source's own
 */
export function selectPending(path: string, title: string, category: string | null = null): void {
  store.setState({
    pendingPath: path,
    pendingTitle: title,
    chosenCategory: category ?? categoryOfPath(parseTranslatedPath(path).path),
    pickerError: null,
    createOpen: true,
  });
  // A template has no pictures to fetch.
  if (!isTemplatePath(path)) warmCompiler(path);
}

/**
 * Picks the blank template for one category. The campaign has a template of
 * its own; every other category shares the scenario template.
 *
 * @param category draft-scenarios subdirectory, e.g. "clash" or "campaigns"
 */
export function pickBlank(category: string): void {
  const kind = category === "campaigns" ? "campaign" : "scenario";
  const template = blankTemplate(kind, store.getState().scenarioLanguage);
  selectPending(template.path, template.title, category);
}

/**
 * A radio in the "Game mode" group was checked. A blank pick follows it,
 * since the campaign has a template of its own; a copy keeps its source.
 */
export function chooseCategory(category: string): void {
  const { pendingPath } = store.getState();
  if (pendingPath && isTemplatePath(pendingPath)) {
    pickBlank(category);
    return;
  }
  store.setState({ chosenCategory: category });
}
