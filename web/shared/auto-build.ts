// The pause "Build as you type" waits for. Free of the DOM, so Node can test it.

/** How long the typing must rest before the PDF rebuilds, in ms. */
export const AUTO_BUILD_DELAY_MS = 400;

/** The clock a pause runs on. */
export interface PauseTimers {
  set(run: () => void, delayMs: number): unknown;
  clear(handle: unknown): void;
}

const pageTimers: PauseTimers = {
  set: (run, delayMs) => setTimeout(run, delayMs),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/**
 * Makes a timer that runs `act` once after `delayMs` with no touch. Each
 * touch() starts the wait again; cancel() drops it.
 */
export function createPause(
  delayMs: number,
  act: () => void,
  timers: PauseTimers = pageTimers,
): { touch(): void; cancel(): void } {
  let handle: unknown = null;
  const cancel = (): void => {
    if (handle !== null) timers.clear(handle);
    handle = null;
  };
  return {
    touch() {
      cancel();
      handle = timers.set(() => {
        handle = null;
        act();
      }, delayMs);
    },
    cancel,
  };
}
