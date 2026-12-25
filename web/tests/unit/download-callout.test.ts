// Tier 1. When the dialog that asks for feedback may follow a download.

import assert from "node:assert/strict";
import { test } from "node:test";

import { CALLOUT_INTERVAL_MS, CALLOUT_NEVER, calloutDue } from "../../shared/download-callout.ts";

const NOW = Date.UTC(2027, 0, 1);

test("it is due when nothing readable is remembered", () => {
  for (const saved of [null, "", "nonsense"]) assert.equal(calloutDue(saved, NOW), true);
});

test("it waits out the interval after a showing", () => {
  assert.equal(calloutDue(String(NOW - CALLOUT_INTERVAL_MS + 1), NOW), false);
  assert.equal(calloutDue(String(NOW - CALLOUT_INTERVAL_MS), NOW), true);
});

test("a dismissal holds however much time passes", () => {
  assert.equal(calloutDue(CALLOUT_NEVER, NOW + 100 * CALLOUT_INTERVAL_MS), false);
});
