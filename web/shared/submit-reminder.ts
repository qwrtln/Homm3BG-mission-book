// When the "Saved. Send it in?" dialog may follow a save to GitHub.

/** The shortest time between two showings for one scenario. */
export const REMINDER_INTERVAL_MS = 24 * 60 * 60 * 1000;

/** The time of each scenario's last showing in milliseconds, by the branch it is saved to. */
export type Reminders = Record<string, number>;

/**
 * The showings that still hold a scenario's dialog back. Older ones, and
 * anything unreadable, are dropped.
 *
 * @param saved what the browser remembers: Reminders as JSON, or null
 */
export function recentReminders(saved: string | null, now: number): Reminders {
  let parsed: unknown;
  try {
    parsed = JSON.parse(saved ?? "{}");
  } catch {
    return {};
  }
  if (typeof parsed !== "object" || parsed === null) return {};
  return Object.fromEntries(
    Object.entries(parsed).filter(([, shown]) => typeof shown === "number" && now - shown < REMINDER_INTERVAL_MS),
  );
}
