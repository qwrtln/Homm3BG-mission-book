// The phrasebook dialog's actions: loading the phrases, opening the dialog and
// writing a phrase into the editor.

import { isLatexDraft } from "../../shared/build-plan.ts";
import { type Language, translatedPath } from "../../shared/languages.ts";
import { belongsUnder, headingAt, inUnitsList, type PhrasePlace, phrasePlace } from "../../shared/phrase-place.ts";
import { mergePhrases, type Phrase, type PhraseScenario } from "../../shared/phrasebook.ts";
import { openDialog, store } from "../store.ts";
import { requireEditor } from "./editor-api.ts";
import { fetchRepoText } from "./files.ts";
import { showToast } from "./toast.ts";

const loading = new Map<Language, Promise<Phrase[]>>();

/** The phrases of the scenarios fully translated into a language, read from their translated copies. */
async function translatedPhrases(language: Exclude<Language, "en">): Promise<Phrase[]> {
  const { default: translated } = await import("virtual:translations");
  const results = await Promise.allSettled(
    translated[language].map(async (path): Promise<PhraseScenario> => {
      const [source, english] = await Promise.all([fetchRepoText(translatedPath(path, language)), fetchRepoText(path)]);
      return { path, source, english };
    }),
  );
  const scenarios = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
  const failed = results.find((result) => result.status === "rejected");
  // One missing copy does not lose the rest.
  if (failed && !scenarios.length) throw failed.reason;
  return mergePhrases(scenarios);
}

/** The book's phrases in a language, fetched the first time they are asked for. A failed fetch is tried again next time. */
export function loadPhrases(language: Language): Promise<Phrase[]> {
  let phrases = loading.get(language);
  if (!phrases) {
    phrases =
      language === "en" ? import("virtual:phrasebook").then((module) => module.default) : translatedPhrases(language);
    loading.set(language, phrases);
    phrases.catch(() => loading.delete(language));
  }
  return phrases;
}

/** Whether there is a scenario to insert into: a workspace is up, and it is not an old .tex draft. */
export function phrasebookOffered(state: { workspaceShown: boolean; chosenPath: string | null }): boolean {
  return state.workspaceShown && !isLatexDraft(state.chosenPath);
}

/** Opens the dialog, where there is a scenario to insert into. */
export function openPhrasebook(): void {
  if (!phrasebookOffered(store.getState())) return;
  store.setState({ phrasebookTarget: "editor" });
  openDialog("phrasebook");
}

/** Where a phrase would go in the open scenario now. */
export function placeOf(phrase: Phrase): PhrasePlace {
  const editor = requireEditor();
  return phrasePlace(editor.getText(), editor.getCursor().line, phrase);
}

/** The phrasebook's name for the section the cursor is in, or "" when it has none. */
export function cursorSection(phrases: readonly Phrase[]): string {
  const editor = requireEditor();
  const { line } = editor.getCursor();
  if (inUnitsList(editor.getText(), line)) return phrases.find((phrase) => phrase.units)?.section ?? "";
  const heading = headingAt(editor.getText(), line);
  return (heading !== null && phrases.find((phrase) => belongsUnder(phrase, heading))?.section) || "";
}

/** Writes a phrase into its section, shows where it went and offers to take it back. */
export function insertPhrase(phrase: Phrase): void {
  const editor = requireEditor();
  const { section, from, to, insert, line } = placeOf(phrase);
  editor.insertBlock(from, to, insert);
  editor.flashLine(line);
  const written = editor.getText();
  const added = section === null ? `Inserted at line ${line}.` : `Added to ${section}.`;
  const hide = showToast(added, "ok", {
    label: "Undo",
    run() {
      editor.undo();
      editor.focus();
    },
  });
  // Undo takes back the last step, so it goes once another edit is the last one.
  const stop = store.subscribe(({ editorText, toast }) => {
    if (editorText === written && toast?.message === added) return;
    stop();
    hide();
  });
}
