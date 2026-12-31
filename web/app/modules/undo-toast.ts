// The notice after a command was written into the editor, which offers to take it back.

import { store } from "../store.ts";
import type { EditorApi } from "./editor-api.ts";
import { showToast } from "./toast.ts";

/** Says what was just inserted, with Undo for as long as that stays the last edit. */
export function offerUndo(editor: EditorApi, message: string): void {
  const written = editor.getText();
  const hide = showToast(message, "ok", {
    label: "Undo",
    run() {
      editor.undo();
      editor.focus();
    },
  });
  // Undo takes back the last step, so it goes once another edit is the last one.
  const stop = store.subscribe(({ editorText, toast }) => {
    if (editorText === written && toast?.message === message) return;
    stop();
    hide();
  });
}
