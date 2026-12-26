// The dialog that follows a save to GitHub and suggests a pull request
// (components/SubmitReminderDialog.tsx): when it shows, and what is remembered.

import { recentReminders } from "../../shared/submit-reminder.ts";
import { store } from "../store.ts";
import { githubSaveState } from "./github-save-state.ts";
import { rememberedSetting } from "./remembered-setting.ts";
import { setStatus } from "./status.ts";
import { isForeign } from "./submit.ts";

const reminders = rememberedSetting("wasm-scenario-builder:submit-reminder");

// The status when the dialog opened, which "Not yet" replaces.
let savedStatus: string | null = null;

/**
 * Shows the dialog after a save, at most once a day for each scenario. Not to
 * project members, not once the pull request exists, and not for a scenario
 * in a language the book does not take.
 */
export function offerSubmitReminder(saved: SaveTarget): void {
  const { workspaceShown, prUrl, openingPr, status } = store.getState();
  // The save may end after the scenario was closed or another one opened.
  if (!workspaceShown || githubSaveState.lastSaveTarget !== saved) return;
  if (saved.isMember || prUrl !== null || openingPr || isForeign()) return;
  if (document.querySelector("dialog[open]")) return;
  const now = Date.now();
  const recent = recentReminders(reminders.recall(), now);
  if (saved.branch in recent) return;
  reminders.remember(JSON.stringify({ ...recent, [saved.branch]: now }));
  savedStatus = status.text;
  store.setState({ submitReminder: true });
}

/** Closes the dialog. */
export function closeSubmitReminder(): void {
  store.setState({ submitReminder: false });
}

/** "Not yet": closes the dialog, and the status bar says where the scenario stands. */
export function postponeSubmit(): void {
  closeSubmitReminder();
  // A build may have written its own status meanwhile; that one stays.
  const { status } = store.getState();
  if (!status.spinning && status.text === savedStatus) setStatus("Saved. Not sent yet.");
}
