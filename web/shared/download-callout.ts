// When the "Did you enjoy using the builder?" dialog may follow a download.

/** What the browser remembers after "Don't show again", or once a link was followed. */
export const CALLOUT_NEVER = "never";

/** The shortest time between two showings. */
export const CALLOUT_INTERVAL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Whether the dialog may show now.
 *
 * @param saved what the browser remembers: CALLOUT_NEVER, the time of the last
 *   showing in milliseconds, or null; anything else counts as null
 */
export function calloutDue(saved: string | null, now: number): boolean {
  if (saved === CALLOUT_NEVER) return false;
  const last = saved ? Number(saved) : Number.NaN;
  return !Number.isFinite(last) || now - last >= CALLOUT_INTERVAL_MS;
}
