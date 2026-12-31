import { useEffect, useRef } from "react";
import { followMapNames } from "../../modules/book-map.ts";
import { MAP_EDITOR_URL } from "../../modules/config.ts";
import { dialogClosed, type ImagesTab, store, useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { Dialog, DialogTitle } from "../ui/Dialog.tsx";
import { Link } from "../ui/Link.tsx";
import { Tabs } from "../ui/Tabs.tsx";
import { ArtField } from "./ArtField.tsx";
import { UploadPanel } from "./UploadPanel.tsx";

/**
 * The header's Maps & images button opens this dialog, and a double-click on a
 * map or on the header picture of the PDF. No server: a chosen file never
 * leaves the browser, it joins the virtual filesystem the build compiles from,
 * under an editable target name. One tab for each kind shows at a time; all
 * three stay in the page.
 */
export function UploadDialog() {
  const open = useAppStore((s) => s.dialogs.upload);
  const tab = useAppStore((s) => s.imagesTab);
  const focus = useAppStore((s) => s.imagesFocus);
  const maps = useAppStore((s) => s.uploadPanels.dialog.maps.length);
  const header = useAppStore((s) => (s.uploadPanels.dialog.header ? 1 : 0));
  const art = useAppStore((s) => s.uploadPanels.dialog.art.length);
  const body = useRef<HTMLDivElement>(null);

  // After the Dialog's own effect, which shows it: a closed dialog takes no focus.
  useEffect(() => {
    if (!open) return;
    if (!focus) {
      // The first choice on the Maps tab. Behind another tab it is hidden and takes no focus.
      body.current?.querySelector<HTMLElement>("#upload-maps-draw")?.focus();
      return;
    }
    const card = body.current?.querySelector<HTMLElement>("[data-marked]");
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "nearest" });
  }, [open, focus]);

  const counted = (label: string, count: number) => (count ? `${label} (${count})` : label);
  const tabs: { id: ImagesTab; label: string }[] = [
    { id: "maps", label: counted("Maps", maps) },
    { id: "header", label: counted("Header image", header) },
    { id: "art", label: counted("Art", art) },
  ];

  return (
    <Dialog
      id="upload-dialog"
      labelledBy="upload-title"
      size="lg"
      open={open}
      onClose={() => {
        store.setState({ imagesFocus: null });
        followMapNames(); // a name box can close with the dialog, with no blur
        dialogClosed("upload");
      }}
    >
      <div ref={body} className="flex flex-col gap-3.5 text-small">
        <DialogTitle id="upload-title">Maps & images</DialogTitle>
        <Tabs
          label="Kind of picture"
          tabs={tabs}
          value={tab}
          onChange={(imagesTab) => store.setState({ imagesTab })}
          panel="upload-panel"
        />
        {/* One height for every tab, so the tabs and Done stay where they are. */}
        <div
          id="upload-panel"
          role="tabpanel"
          aria-labelledby={`upload-panel-tab-${tab}`}
          className="h-[clamp(8rem,calc(100dvh-16rem),32rem)]"
        >
          <div className="images-tab" hidden={tab !== "maps"}>
            <UploadPanel
              panel="dialog"
              show="maps"
              mapCodes
              headerHint={null}
              mapsHint={
                <>
                  Make one map for the whole scenario, or one per player count and tick the counts it is for. A PNG from
                  the{" "}
                  <Link href={MAP_EDITOR_URL} external>
                    standalone map editor
                  </Link>{" "}
                  works too.
                </>
              }
            />
          </div>
          <div className="images-tab" hidden={tab !== "header"}>
            <UploadPanel
              panel="dialog"
              show="header"
              headerHint="The library has the skills, spells and heroes of the game. An upload is a PNG or JPG, named after the scenario; rename it if you like."
              mapsHint={null}
            />
          </div>
          <div className="images-tab" hidden={tab !== "art"}>
            <ArtField hint="Faint pictures that fill empty space. An upload keeps its own name; a gray PNG with a clear background looks best." />
          </div>
        </div>
        <div className="flex justify-end">
          <Button id="upload-done" variant="primary" type="submit" value="done">
            Done
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
