import { useEffect, useRef, useState } from "react";
import { isLatexDraft } from "../../shared/build-plan.ts";
import { useAppStore } from "../store.ts";
import { ForkArrow } from "./ForkArrow.tsx";
import { Button } from "./ui/Button.tsx";
import { Checkbox } from "./ui/Checkbox.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";

/** Save and Open PR; signed out, the button that signs in to save stands in for both. */
const SAVE_BUTTONS = ["github-save", "github-open-pr", "github-signin"] as const;

export const LATEX_NOTICE_KEY = "wasm-scenario-builder:latex-notice-muted";

function readMuted(): boolean {
  try {
    return localStorage.getItem(LATEX_NOTICE_KEY) !== null;
  } catch {
    return false; // blocked storage: keep telling
  }
}

/** Tells a contributor who opens a LaTeX draft why it does not build, and how to get help with it. */
export function LatexNoticeDialog() {
  const path = useAppStore((state) => state.chosenPath);
  const shown = useAppStore((state) => state.workspaceShown);
  const entrance = useAppStore((state) => state.workspaceEntrance);
  // One opening of one draft: each gets the notice, also a return from the welcome screen.
  const opening = `${entrance}:${path}`;
  const [closed, setClosed] = useState<string | null>(null);
  const [muted, setMuted] = useState(readMuted);
  const [ticked, setTicked] = useState(false);
  const open = shown && isLatexDraft(path) && !muted && closed !== opening;

  // The browser would focus the checkbox, the first control.
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) ok.current?.focus();
  }, [open]);

  const close = () => {
    setClosed(opening);
    if (!ticked) return;
    setMuted(true);
    try {
      localStorage.setItem(LATEX_NOTICE_KEY, "1");
    } catch {
      /* blocked storage: muted until the page reloads */
    }
  };

  return (
    <Dialog id="latex-dialog" labelledBy="latex-title" open={open} onClose={close}>
      <DialogTitle id="latex-title">This draft is LaTeX, not Typst</DialogTitle>
      <p className="mb-2">The Mission Book moved to Typst, so this draft cannot be built here.</p>
      <p id="latex-help" className="mb-2">
        If you need help, save it and send it as a pull request. A maintainer will convert it to Typst.
      </p>
      <Checkbox
        id="latex-mute"
        label="I understand, don't show again"
        checked={ticked}
        onChange={(event) => setTicked(event.target.checked)}
      />
      <DialogActions>
        <Button ref={ok} type="submit">
          OK
        </Button>
      </DialogActions>
      {open && <ForkArrow textId="latex-help" targetIds={SAVE_BUTTONS} />}
    </Dialog>
  );
}
