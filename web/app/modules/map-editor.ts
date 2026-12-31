// Drives the map editor's iframe in the "Draw a map" dialog
// (components/MapEditorDialog.tsx). The frame is sandboxed without
// allow-same-origin: its origin is opaque, so a message is authenticated by the
// window it came from and posted with the target origin "*". Never send it a
// secret.

import { flushSync } from "react-dom";
import { MAP_MAX_WIDTH } from "../../shared/image-check.ts";
import { parseMapEditorMessage } from "../../shared/map-editor.ts";
import { MAP_FILES_DIR, MAX_MAP_FILES, normalizeMapCode } from "../../shared/upload-names.ts";
import { type MapEditorState, store, type UploadPanelId } from "../store.ts";
import { switchBookMap } from "./book-map.ts";
import { MAP_EDITOR_URL, REPO } from "./config.ts";
import { confirmAction } from "./dom.ts";
import { showToast } from "./toast.ts";
import { addDrawnMap, replaceDrawnMap } from "./upload-panel.ts";

const LOAD_TIMEOUT_MS = 20_000;

let attached: HTMLIFrameElement | null = null;

/** @returns the map editor's address: the configured one, else the hosted one */
export function mapEditorBase(): string {
  const env = import.meta.env as ImportMetaEnv | undefined;
  return env?.VITE_MAP_EDITOR_URL || MAP_EDITOR_URL;
}

/**
 * Opens the map editor for a panel: on a layout's save string, or empty for a
 * new layout. Does nothing while it is open, or for a new layout in a full panel.
 */
export function openMapEditor(panel: UploadPanelId, uploadId?: number): void {
  const { mapEditor, uploadPanels } = store.getState();
  if (mapEditor) return;
  const { maps } = uploadPanels[panel];
  let map = "";
  if (uploadId === undefined) {
    if (maps.length >= MAX_MAP_FILES) return;
  } else {
    const layout = maps.find((item) => item.id === uploadId);
    if (!layout) return;
    map = normalizeMapCode(layout.mapCode) ?? "";
  }
  showMapEditor(panel, uploadId ?? null, null, map);
}

function showMapEditor(panel: UploadPanelId, uploadId: number | null, copyOf: string | null, map: string): void {
  store.setState({
    mapEditor: { panel, uploadId, copyOf, map, phase: "loading", problem: null, dirty: false, empty: true },
  });
}

/** @returns a saved layout's save string, or null when it cannot be read */
async function fetchLayout(layout: string): Promise<string | null> {
  try {
    const response = await fetch(`${REPO}/${MAP_FILES_DIR}${layout}`);
    return response.ok ? normalizeMapCode(await response.text()) || null : null;
  } catch {
    return null;
  }
}

/** Opens the map editor on a copy of a book map's saved layout; using it switches the scenario to the copy. */
export async function editBookMapCopy(bookName: string, layout: string): Promise<void> {
  const { chosenPath } = store.getState();
  const map = await fetchLayout(layout);
  // Another scenario, or another map editor, may have come meanwhile.
  const now = store.getState();
  if (now.chosenPath !== chosenPath || !now.dialogs.upload || now.mapEditor) return;
  if (map === null) {
    showToast("The saved layout could not be loaded. Try again.", "bad");
    return;
  }
  if (now.uploadPanels.dialog.maps.length >= MAX_MAP_FILES) return;
  showMapEditor("dialog", null, bookName, map);
}

function patch(fields: Partial<MapEditorState>): void {
  const { mapEditor } = store.getState();
  if (mapEditor) store.setState({ mapEditor: { ...mapEditor, ...fields } });
}

function post(message: { type: "load"; map: string } | { type: "export"; maxWidth: number }): void {
  attached?.contentWindow?.postMessage(message, "*");
}

function receive(data: unknown): void {
  const state = store.getState().mapEditor;
  const message = parseMapEditorMessage(data);
  if (!state || !message) return;
  switch (message.type) {
    case "ready":
      post({ type: "load", map: state.map });
      patch({ phase: "ready", problem: state.problem === "timeout" ? null : state.problem });
      break;
    case "state":
      patch({ dirty: message.dirty, empty: message.empty });
      break;
    case "map":
      if (state.phase !== "exporting") return;
      // Closed first: a copy of a book map closes the dialog underneath too.
      flushSync(() => store.setState({ mapEditor: null }));
      if (state.copyOf !== null) switchBookMap(state.copyOf, message.png, message.map);
      else if (state.uploadId === null) addDrawnMap(state.panel, message.png, message.map);
      else replaceDrawnMap(state.panel, state.uploadId, message.png, message.map);
      break;
    case "failed":
      patch({ phase: "ready", problem: message.step });
      break;
  }
}

/** Listens to the mounted iframe and starts the load timeout; returns the cleanup. */
export function attachMapEditorFrame(frame: HTMLIFrameElement): () => void {
  attached = frame;
  const listener = (event: MessageEvent): void => {
    if (frame.contentWindow && event.source === frame.contentWindow) receive(event.data);
  };
  window.addEventListener("message", listener);
  const timeout = setTimeout(() => {
    if (store.getState().mapEditor?.phase === "loading") patch({ problem: "timeout" });
  }, LOAD_TIMEOUT_MS);
  return () => {
    window.removeEventListener("message", listener);
    clearTimeout(timeout);
    if (attached === frame) attached = null;
  };
}

/** Asks the map editor for the drawn map; its answer stages it and closes the dialog. */
export function requestMap(): void {
  if (store.getState().mapEditor?.phase !== "ready" || !attached) return;
  patch({ phase: "exporting", problem: null });
  post({ type: "export", maxWidth: MAP_MAX_WIDTH });
}

/** Closes the map editor, asking first when the map has unsaved changes. */
export async function closeMapEditor(): Promise<void> {
  const { mapEditor } = store.getState();
  if (!mapEditor) return;
  if (mapEditor.dirty) {
    const discard = await confirmAction({
      title: "Discard the map changes?",
      message: "The map has changes that are not in the scenario's images.",
      warning: "Closing the map editor loses them.",
      okLabel: "Discard changes",
      cancelLabel: "Keep drawing",
      danger: true,
    });
    if (!discard) return;
  }
  store.setState({ mapEditor: null });
}
