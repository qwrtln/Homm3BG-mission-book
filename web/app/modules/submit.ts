// The "Before you open a pull request" dialog: what still stands between the
// scenario and a pull request. The rules
// themselves live in shared/submit-gates.ts and the dialog is
// components/workspace/SubmitDialog.tsx; this module asks it and waits for the answer.

import { scenarioLanguage } from "../../shared/languages.ts";
import { type Blocker, submitBlockers } from "../../shared/submit-gates.ts";
import { builtFingerprint } from "../pdf/view.ts";
import { store } from "../store.ts";
import { isDirty } from "./dirty.ts";

/** What each unmet condition says in the dialog. */
export const BLOCKER_TEXT: Record<Blocker, string> = {
  language: "The Mission Book takes scenarios in English only. You can still save and download this one.",
  unsaved: "Save your changes",
  unbuilt: "Build the PDF from your saved text",
  building: "Wait for the build to finish",
};

/**
 * What keeps the open scenario from being submitted right now, read fresh
 * from the app's state every time.
 */
export function currentSubmitBlockers(): Blocker[] {
  return submitBlockers({
    language: scenarioLanguage(store.getState().editorText),
    dirty: isDirty(),
    building: store.getState().building,
    clean: store.getState().clean,
    built: builtFingerprint(),
  });
}

/** Whether the open scenario, as typed or as last saved, is in a language the book does not take. */
export function isForeign(): boolean {
  const { editorText, clean } = store.getState();
  return [editorText, clean?.text ?? ""].some((text) => scenarioLanguage(text) !== "en");
}

/**
 * Shows the dialog and waits for the answer. A second question while one is
 * open answers the first with Cancel.
 *
 * @returns true on confirm, false on Cancel or Escape
 */
export function askToSubmit(): Promise<boolean> {
  store.getState().submit?.resolve(false);
  return new Promise((resolve) => {
    store.setState({ submit: { resolve } });
  });
}

/** Answers the open dialog and removes it. */
export function answerSubmit(confirmed: boolean): void {
  const { submit } = store.getState();
  if (submit === null) return;
  store.setState({ submit: null });
  submit.resolve(confirmed);
}
