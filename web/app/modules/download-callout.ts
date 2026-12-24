// The dialog that asks for feedback after a download
// (components/DownloadCalloutDialog.tsx): when it shows, and what is remembered.

import { CALLOUT_NEVER, calloutDue } from "../../shared/download-callout.ts";
import { store } from "../store.ts";

export const DOWNLOAD_CALLOUT_KEY = "wasm-scenario-builder:download-callout";

/** Lets the browser's own download notice come first. */
const DELAY_MS = 1000;

// What was remembered last, for a browser that blocks storage.
let remembered: string | null = null;

function recall(): string | null {
  try {
    return localStorage.getItem(DOWNLOAD_CALLOUT_KEY) ?? remembered;
  } catch {
    return remembered;
  }
}

function remember(value: string): void {
  remembered = value;
  try {
    localStorage.setItem(DOWNLOAD_CALLOUT_KEY, value);
  } catch {
    // Private mode or blocked storage: it holds for this visit only.
  }
}

/** Shows the dialog shortly after a finished download, when it is due. */
export function offerDownloadCallout(downloaded: "pdf" | "project"): void {
  setTimeout(() => {
    const { workspaceShown, isMember } = store.getState();
    if (!workspaceShown || isMember || !calloutDue(recall(), Date.now())) return;
    if (document.querySelector("dialog[open]")) return;
    remember(String(Date.now()));
    store.setState({ downloadCallout: downloaded });
  }, DELAY_MS);
}

/** Closes the dialog; it may come back after a while. */
export function closeDownloadCallout(): void {
  if (store.getState().downloadCallout) store.setState({ downloadCallout: null });
}

/** Closes the dialog for good in this browser. */
export function dismissDownloadCallout(): void {
  remember(CALLOUT_NEVER);
  closeDownloadCallout();
}
