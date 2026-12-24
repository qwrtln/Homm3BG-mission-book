import { useLayoutEffect, useRef } from "react";
import { mapEditorFrameUrl } from "../../shared/map-editor.ts";
import { attachMapEditorFrame, closeMapEditor, mapEditorBase, requestMap } from "../modules/map-editor.ts";
import { MAP_EDITOR_URL } from "../modules/upload-panel.ts";
import { type MapEditorState, useAppStore } from "../store.ts";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogTitle } from "./ui/Dialog.tsx";
import { Link } from "./ui/Link.tsx";

function StatusText({ state }: { state: MapEditorState }) {
  if (state.problem === "timeout")
    return (
      <>
        The map editor did not load. Check your connection, or{" "}
        <Link href={MAP_EDITOR_URL} external>
          use it in a new tab
        </Link>{" "}
        and upload the image.
      </>
    );
  if (state.problem === "load") return "This layout's map editor string could not be opened. The map starts empty.";
  if (state.problem === "export") return "The map image could not be made. Try again.";
  return state.phase === "loading" ? "Loading the map editor…" : null;
}

/**
 * The map editor, another site's page. It is sandboxed without
 * allow-same-origin: it must never reach this origin's storage, which holds
 * the GitHub token.
 */
function Frame() {
  const ref = useRef<HTMLIFrameElement>(null);

  // A layout effect: the listener must be there before the frame can say it is ready.
  useLayoutEffect(() => (ref.current ? attachMapEditorFrame(ref.current) : undefined), []);

  return (
    <iframe
      ref={ref}
      id="map-editor-frame"
      title="Map editor"
      src={mapEditorFrameUrl(mapEditorBase(), location.origin)}
      sandbox="allow-scripts allow-downloads allow-popups allow-modals allow-forms"
      allow="clipboard-write"
      className="min-h-0 w-full flex-1 rounded-sm border border-line"
    />
  );
}

/** Draws a map without leaving the builder: the map editor in a frame, and a button that stages what it drew. */
export function MapEditorDialog() {
  const state = useAppStore((s) => s.mapEditor);

  return (
    <Dialog
      id="map-editor-dialog"
      labelledBy="map-editor-title"
      open={state !== null}
      size="full"
      onEscape={() => void closeMapEditor()}
      onClose={() => {}}
    >
      {state && (
        <>
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="mr-auto [&>h2]:my-0">
              <DialogTitle id="map-editor-title">Draw a map</DialogTitle>
            </div>
            {/* On a narrow screen the text takes its own row, under the buttons. */}
            <p
              id="map-editor-status"
              role="status"
              className={`order-last m-0 basis-full text-small sm:order-none sm:flex-1 sm:basis-0 sm:text-right max-sm:empty:-mt-2 ${state.problem ? "text-bad" : "text-muted"}`}
            >
              <StatusText state={state} />
            </p>
            <div className="flex gap-2">
              <Button id="map-editor-cancel" onClick={() => void closeMapEditor()}>
                Cancel
              </Button>
              <Button
                id="map-editor-use"
                variant="primary"
                disabled={state.phase !== "ready" || state.empty}
                onClick={requestMap}
              >
                {state.phase === "exporting" ? "Adding…" : "Use this map"}
              </Button>
            </div>
          </div>
          <Frame />
        </>
      )}
    </Dialog>
  );
}
