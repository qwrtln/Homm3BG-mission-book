// The dialog that asks for feedback after a download
// (components/DownloadCalloutDialog.tsx): when it shows, and what is remembered.

import { CALLOUT_NEVER, calloutDue } from "../../shared/download-callout.ts";
import { store } from "../store.ts";
import { rememberedSetting } from "./remembered-setting.ts";

const callout = rememberedSetting("wasm-scenario-builder:download-callout");

/** Lets the browser's own download notice come first. */
const DELAY_MS = 1000;

/** Shows the dialog shortly after a finished download, when it is due. */
export function offerDownloadCallout(downloaded: "pdf" | "project"): void {
  setTimeout(() => {
    const { workspaceShown, isMember } = store.getState();
    if (!workspaceShown || isMember || !calloutDue(callout.recall(), Date.now())) return;
    if (document.querySelector("dialog[open]")) return;
    callout.remember(String(Date.now()));
    store.setState({ downloadCallout: downloaded });
  }, DELAY_MS);
}

/** Closes the dialog; it may come back after a while. */
export function closeDownloadCallout(): void {
  if (store.getState().downloadCallout) store.setState({ downloadCallout: null });
}

/** Closes the dialog for good in this browser. */
export function dismissDownloadCallout(): void {
  callout.remember(CALLOUT_NEVER);
  closeDownloadCallout();
}
