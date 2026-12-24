// The phrasebook dialog's actions: loading the phrases, opening the dialog and
// writing a phrase into the editor.

import { isLatexDraft } from "../../shared/build-plan.ts";
import { type Phrase, phraseInsertion } from "../../shared/phrasebook.ts";
import { openDialog, store } from "../store.ts";
import { requireEditor } from "./editor-api.ts";

let loading: Promise<Phrase[]> | null = null;

/** The book's phrases, fetched the first time they are asked for. A failed fetch is tried again next time. */
export function loadPhrases(): Promise<Phrase[]> {
  loading ??= import("virtual:phrasebook").then(
    (module) => module.default,
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** Whether there is a scenario to insert into: a workspace is up, and it is not an old .tex draft. */
export function phrasebookOffered(state: { workspaceShown: boolean; chosenPath: string | null }): boolean {
  return state.workspaceShown && !isLatexDraft(state.chosenPath);
}

/** Opens the dialog, where there is a scenario to insert into. */
export function openPhrasebook(): void {
  if (phrasebookOffered(store.getState())) openDialog("phrasebook");
}

/** Writes a phrase at the cursor's line, after whatever the line already holds. A selection stays. */
export function insertPhrase(phrase: Phrase): void {
  const editor = requireEditor();
  const { line } = editor.getCursor();
  const text = editor.getLine(line);
  editor.setSelection({ line, ch: text.length });
  // A paragraph written right under another line would run on into it.
  const joins = !phrase.item && !text.trim() && line > 0 && editor.getLine(line - 1).trim() !== "";
  editor.insertAtCursor((joins ? "\n" : "") + phraseInsertion(phrase, text));
}
