import { useState } from "react";
import { scenarioLanguage } from "../../shared/languages.ts";
import { downloadProject } from "../modules/build.ts";
import { closeDownloadCallout, dismissDownloadCallout } from "../modules/download-callout.ts";
import { openDialog, useAppStore } from "../store.ts";
import { DISCORD_URL, FeedbackLinks } from "./FeedbackLinks.tsx";
import { Button } from "./ui/Button.tsx";
import { Checkbox } from "./ui/Checkbox.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";
import { Link } from "./ui/Link.tsx";

/**
 * Follows a PDF or project download: asks for feedback, and says how a
 * scenario gets into the book, with or without a GitHub account.
 * `modules/download-callout.ts` decides when it shows.
 */
export function DownloadCalloutDialog() {
  const downloaded = useAppStore((s) => s.downloadCallout);
  // Only an English scenario can become a pull request.
  const canSignIn = useAppStore((s) => !s.signedIn && scenarioLanguage(s.editorText) === "en");

  const [never, setNever] = useState(false);

  return (
    <Dialog
      id="download-callout"
      labelledBy="download-callout-title"
      open={downloaded !== null}
      closeOnBackdrop
      onClose={() => (never ? dismissDownloadCallout() : closeDownloadCallout())}
    >
      <DialogTitle id="download-callout-title">Did you enjoy using the builder?</DialogTitle>
      <p className="mb-2">It is made by fans, for fans. Tell us what worked and what did not.</p>
      <FeedbackLinks prefix="callout" order={["discord", "bgg", "github"]} onFollow={dismissDownloadCallout} />
      <h3 className="mt-4 mb-1 text-body font-bold">Want your scenario in the Mission Book?</h3>
      <p className="mb-2">
        Send us the project file (.zip){" "}
        <Link id="callout-send" href={DISCORD_URL} external onClick={dismissDownloadCallout}>
          on Discord
        </Link>
        {canSignIn && (
          <>
            , or{" "}
            <Button
              id="callout-signin"
              variant="link"
              className="-mx-1"
              onClick={() => {
                closeDownloadCallout();
                openDialog("signin");
              }}
            >
              sign in with GitHub
            </Button>{" "}
            to open a pull request
          </>
        )}
        .
      </p>
      {downloaded === "pdf" && (
        <Button id="callout-project" onClick={() => void downloadProject()}>
          Download project
        </Button>
      )}
      <div className="mt-4">
        <Checkbox
          id="callout-never"
          label="Don't show again"
          checked={never}
          onChange={(event) => setNever(event.target.checked)}
        />
      </div>
      <DialogActions>
        <Button id="callout-close" type="submit" value="close">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
