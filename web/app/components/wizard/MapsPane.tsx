import { MAX_MAP_FILES } from "../../../shared/upload-names.ts";
import { MAP_EDITOR_URL } from "../../modules/upload-panel.ts";
import { Link } from "../ui/Link.tsx";
import { UploadPanel } from "../uploads/UploadPanel.tsx";
import { Pane, type PaneProps } from "./Pane.tsx";

const MAPS_HINT = `Up to ${MAX_MAP_FILES} maps. You can also drop PNG files here.`;

/** Pane 12: the map layouts. */
export function MapsPane({ hidden }: PaneProps) {
  return (
    <Pane id="maps" hidden={hidden}>
      <h3>Maps</h3>
      <p className="hint">
        Draw one map for the whole Scenario, or one per player count and tick the counts it is for. A PNG from the{" "}
        <Link href={MAP_EDITOR_URL} external>
          standalone map editor
        </Link>{" "}
        works too.
      </p>
      <UploadPanel panel="wizard" show="maps" headerHint={null} mapsHint={MAPS_HINT} />
    </Pane>
  );
}
