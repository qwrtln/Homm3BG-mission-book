// The dialog that follows a save to GitHub and suggests a pull request
// (components/SubmitReminderDialog.tsx): when it shows, and what is remembered.

import { type Reminders, recentReminders } from "../../shared/submit-reminder.ts";
import { store } from "../store.ts";
import { githubSaveState } from "./github-save-state.ts";
import { setStatus } from "./status.ts";
import { isForeign } from "./submit.ts";

export const SUBMIT_REMINDER_KEY = "wasm-scenario-builder:submit-reminder";

// What was remembered last, for a browser that blocks storage.
let remembered: string | null = null;

// The status the save left, which "Not yet" replaces.
let savedStatus: string | null = null;

function recall(): string | null {
  try {
    return localStorage.getItem(SUBMIT_REMINDER_KEY) ?? remembered;
  } catch {
    return remembered;
  }
}

function remember(reminders: Reminders): void {
  remembered = JSON.stringify(reminders);
  try {
    localStorage.setItem(SUBMIT_REMINDER_KEY, remembered);
  } catch {
    // Private mode or blocked storage: it holds for this visit only.
  }
}

/**
 * Shows the dialog after a save, at most once a day for each scenario. Not to
 * project members, not once the pull request exists, and not for a scenario
 * in a language the book does not take.
 */
export function offerSubmitReminder(saved: SaveTarget): void {
  const { workspaceShown, prUrl, status } = store.getState();
  // The save may end after the scenario was closed or another one opened.
  if (!workspaceShown || githubSaveState.lastSaveTarget !== saved) return;
  if (saved.isMember || prUrl !== null || isForeign()) return;
  if (document.querySelector("dialog[open]")) return;
  const now = Date.now();
  const recent = recentReminders(recall(), now);
  if (saved.branch in recent) return;
  remember({ ...recent, [saved.branch]: now });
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
  if (store.getState().status.text === savedStatus) setStatus("Saved. Not sent yet.");
}
