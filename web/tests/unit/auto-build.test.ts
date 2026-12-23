import assert from "node:assert/strict";
import { test } from "node:test";

import { AUTO_BUILD_DELAY_MS, createPause, type PauseTimers } from "../../shared/auto-build.ts";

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
  let runs = 0;
  const pause = createPause(100, () => runs++, clock);
  return { clock, pause, runs: () => runs };
}

test("the delay is 400 ms", () => {
  assert.equal(AUTO_BUILD_DELAY_MS, 400);
});

test("acts once, after the delay", () => {
  const { clock, pause, runs } = probe();
  pause.touch();
  clock.advance(99);
  assert.equal(runs(), 0);
  clock.advance(1);
  assert.equal(runs(), 1);
  clock.advance(1000);
  assert.equal(runs(), 1);
});

test("each touch starts the wait again", () => {
  const { clock, pause, runs } = probe();
  pause.touch();
  clock.advance(60);
  pause.touch();
  clock.advance(60);
  assert.equal(runs(), 0);
  clock.advance(40);
  assert.equal(runs(), 1);
});

test("cancel drops the wait, and a later touch starts a new one", () => {
  const { clock, pause, runs } = probe();
  pause.touch();
  pause.cancel();
  clock.advance(1000);
  assert.equal(runs(), 0);
  pause.touch();
  clock.advance(100);
  assert.equal(runs(), 1);
});
