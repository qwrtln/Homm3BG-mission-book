// "Build as you type": rebuilds the PDF once the typing rests.

import { AUTO_BUILD_DELAY_MS, createPause } from "../../shared/auto-build.ts";
import { store } from "../store.ts";
import { needsBuild, runBuild } from "./build.ts";

export const AUTO_BUILD_KEY = "wasm-scenario-builder:auto-build";

function buildAfterPause(): void {
  const { autoBuild, workspaceShown, chosenPath } = store.getState();
  if (autoBuild && workspaceShown && chosenPath && needsBuild()) void runBuild({ quiet: true });
}

/** Reads the saved choice (on when there is none) and starts watching for edits. */
export function initAutoBuild(): void {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(AUTO_BUILD_KEY);
  } catch {
    // Private mode or blocked storage: the default holds.
  }
  store.setState({ autoBuild: saved !== "off" });

  const pause = createPause(AUTO_BUILD_DELAY_MS, buildAfterPause);
  store.subscribe((current, previous) => {
    // First, so an edit that comes with the change still gets its build.
    if (current.chosenPath !== previous.chosenPath || (previous.workspaceShown && !current.workspaceShown)) {
      pause.cancel();
    }
    // uploadedFiles is changed in place, so the store never reports it. Its
    // panel's state is replaced after every change to the files.
    if (
      current.editCount !== previous.editCount ||
      current.uploadPanels.dialog !== previous.uploadPanels.dialog ||
      (current.workspaceShown && !previous.workspaceShown)
    ) {
      pause.touch();
    }
    if (current.autoBuild !== previous.autoBuild) {
      if (current.autoBuild) pause.touch();
      else pause.cancel();
    }
  });
}

/** Switches "Build as you type" on or off, and remembers the choice. */
export function toggleAutoBuild(): void {
  const autoBuild = !store.getState().autoBuild;
  // A new status object, same content: the status bar words its stale notice by the mode.
  store.setState((state) => ({ autoBuild, status: { ...state.status } }));
  try {
    localStorage.setItem(AUTO_BUILD_KEY, autoBuild ? "on" : "off");
  } catch {
    // The choice just does not persist.
  }
}
