import { openPullRequest } from "../github/save.ts";
import { closeSubmitReminder, postponeSubmit } from "../modules/submit-reminder.ts";
import { useAppStore } from "../store.ts";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";

/**
 * Follows a save to GitHub: says that a saved scenario is not sent in yet, and
 * offers the pull request. `modules/submit-reminder.ts` decides when it shows.
 */
export function SubmitReminderDialog() {
  const open = useAppStore((s) => s.submitReminder);

  const onClose = (returnValue: string) => {
    if (returnValue !== "open-pr") {
      postponeSubmit();
      return;
    }
    closeSubmitReminder();
    void openPullRequest();
  };

  return (
    <Dialog id="submit-reminder" labelledBy="submit-reminder-title" open={open} closeOnBackdrop onClose={onClose}>
      <DialogTitle id="submit-reminder-title">Saved. Send it in?</DialogTitle>
      <p>Your scenario is on GitHub, but we don't get to see it until you open a pull request.</p>
      <DialogActions>
        <Button id="reminder-later" type="submit" value="later">
          Not yet
        </Button>
        <Button id="reminder-open-pr" variant="primary" type="submit" value="open-pr">
          Open pull request
        </Button>
      </DialogActions>
    </Dialog>
  );
}
