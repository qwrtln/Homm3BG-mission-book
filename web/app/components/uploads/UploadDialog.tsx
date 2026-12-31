import { MAP_EDITOR_URL } from "../../modules/upload-panel.ts";
import { dialogClosed, useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { Dialog, DialogTitle } from "../ui/Dialog.tsx";
import { Link } from "../ui/Link.tsx";
import { ArtField } from "./ArtField.tsx";
import { UploadPanel } from "./UploadPanel.tsx";

/**
 * The header's Maps & images button opens this dialog. No server: a chosen
 * file never leaves the browser, it joins the virtual filesystem the build
 * compiles from, under an editable target name.
 */
export function UploadDialog() {
  const open = useAppStore((s) => s.dialogs.upload);

  return (
    <Dialog id="upload-dialog" labelledBy="upload-title" open={open} onClose={() => dialogClosed("upload")}>
      <div className="flex flex-col gap-3.5 text-small">
        <DialogTitle id="upload-title">Maps & images</DialogTitle>
        <UploadPanel
          panel="dialog"
          mapCodes
          headerHint="The library has the skills, spells and heroes of the game. An upload is a PNG or JPG, named after the scenario; rename it if you like."
          mapsHint={
            <>
              Make one map for the whole scenario, or one per player count and tick the counts it is for. A PNG from the{" "}
              <Link href={MAP_EDITOR_URL} external>
                standalone map editor
              </Link>{" "}
              works too.
            </>
          }
        />
        <ArtField hint="Faint pictures that fill empty space. An upload keeps its own name; a gray PNG with a clear background looks best." />
        <div className="flex justify-end">
          <Button id="upload-done" variant="primary" type="submit" value="done">
            Done
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
