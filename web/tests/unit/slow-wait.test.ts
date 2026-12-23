import assert from "node:assert/strict";
import { test } from "node:test";

import type { PauseTimers } from "../../shared/auto-build.ts";
import { SLOW_WAIT_MS, startSlowWait } from "../../shared/slow-wait.ts";

/** A clock that moves only when told to. */
function fakeClock(): PauseTimers & { advance(ms: number): void } {
  let now = 0;
  let next = 0;
  const waiting = new Map<number, { at: number; run: () => void }>();
  return {
    set(run, delayMs) {
      next += 1;
      waiting.set(next, { at: now + delayMs, run });
      return next;
    },
    clear(handle) {
      waiting.delete(handle as number);
    },
    advance(ms) {
      now += ms;
      for (const [id, timer] of [...waiting]) {
        if (timer.at > now) continue;
        waiting.delete(id);
        timer.run();
      }
    },
  };
}

function probe() {
  const clock = fakeClock();
  let shown = 0;
  const end = startSlowWait(() => shown++, clock);
  return { clock, end, shown: () => shown };
}

test("a wait is slow after 300 ms", () => {
  assert.equal(SLOW_WAIT_MS, 300);
});

test("shows once, when the wait passes the limit", () => {
  const { clock, shown } = probe();
  clock.advance(299);
  assert.equal(shown(), 0);
  clock.advance(1);
  assert.equal(shown(), 1);
  clock.advance(1000);
  assert.equal(shown(), 1);
});

test("a wait that ends first shows nothing", () => {
  const { clock, end, shown } = probe();
  clock.advance(299);
  end();
  clock.advance(1000);
  assert.equal(shown(), 0);
});

test("ending twice, or after it showed, is harmless", () => {
  const { clock, end, shown } = probe();
  clock.advance(300);
  end();
  end();
  assert.equal(shown(), 1);
});
