// When a wait is long enough to say so. Free of the DOM, so Node can test it.

import { createPause, type PauseTimers } from "./auto-build.ts";

/** How long a wait lasts before the page shows it, in ms. */
export const SLOW_WAIT_MS = 300;

/**
 * Starts timing a wait: `show` runs once, when the wait passes SLOW_WAIT_MS.
 *
 * @returns ends the wait; after it, `show` does not run
 */
export function startSlowWait(show: () => void, timers?: PauseTimers): () => void {
  const pause = createPause(SLOW_WAIT_MS, show, timers);
  pause.touch();
  return pause.cancel;
}
