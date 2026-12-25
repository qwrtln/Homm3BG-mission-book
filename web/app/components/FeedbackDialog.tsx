import { dialogClosed, useAppStore } from "../store.ts";
import { FeedbackLinks } from "./FeedbackLinks.tsx";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";

/**
 * The menu's Send feedback item opens this dialog. It links to a new GitHub
 * issue, to Discord and to BoardGameGeek. A link opens in a new tab and
 * closes the dialog, so the contributor comes back to the app, not to the
 * dialog.
 */
export function FeedbackDialog() {
  const open = useAppStore((state) => state.dialogs.feedback);

  return (
    <Dialog id="feedback-dialog" labelledBy="feedback-title" open={open} onClose={() => dialogClosed("feedback")}>
      <DialogTitle id="feedback-title">Send feedback</DialogTitle>
      <p className="mb-2">Found a bug? Is there a feature missing? Let us know.</p>
      <FeedbackLinks prefix="feedback" order={["github", "discord", "bgg"]} onFollow={() => dialogClosed("feedback")} />
      <DialogActions>
        <Button id="feedback-close" type="submit" value="close">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
