import { useEffect, useRef } from "react";
import { scenarioLanguage } from "../../../shared/languages.ts";
import { answerSubmit, BLOCKER_TEXT, currentSubmitBlockers } from "../../modules/submit.ts";
import { useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "../ui/Dialog.tsx";

/**
 * "Before you open a pull request": the unmet conditions, behind askToSubmit()
 * in modules/submit.ts. The conditions are read from the store's fields as
 * they change, so a build or a save that ends under the open dialog updates
 * it, and the title says when none is left. Cancel has focus, the safe default.
 */
export function SubmitDialog() {
  const request = useAppStore((s) => s.submit);
  // The conditions read these; subscribing re-renders the dialog when one changes.
  useAppStore((s) => scenarioLanguage(s.editorText));
  useAppStore((s) => s.building);
  useAppStore((s) => s.dirty);
  useAppStore((s) => s.clean);
  useAppStore((s) => s.lastPdf);
  useAppStore((s) => s.pdfSource);
  useAppStore((s) => s.pdfUploads);
  const blockers = request === null ? [] : currentSubmitBlockers();
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (request !== null) cancel.current?.focus();
  }, [request]);

  const ready = blockers.length === 0;

  return (
    <Dialog
      id="submit-dialog"
      labelledBy="submit-title"
      size="lg"
      open={request !== null}
      // Checked again here, not trusted from when the dialog opened.
      onClose={(returnValue) => answerSubmit(returnValue === "confirm" && ready)}
    >
      <DialogTitle id="submit-title">
        {ready ? "Ready to open a pull request" : "Before you open a pull request"}
      </DialogTitle>
      {!ready && (
        <ul id="submit-blockers" className="mb-3 list-disc pl-5 font-semibold text-bad">
          {blockers.map((blocker) => (
            <li key={blocker} className="mt-1 first:mt-0">
              {BLOCKER_TEXT[blocker]}
            </li>
          ))}
        </ul>
      )}
      <DialogActions>
        <Button ref={cancel} id="submit-cancel" type="submit" value="cancel">
          Cancel
        </Button>
        <Button id="submit-confirm" variant="primary" type="submit" value="confirm" disabled={!ready}>
          Open pull request
        </Button>
      </DialogActions>
    </Dialog>
  );
}
