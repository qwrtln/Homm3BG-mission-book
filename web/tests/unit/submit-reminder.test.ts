// Tier 1. When the dialog that suggests a pull request may follow a save.

import assert from "node:assert/strict";
import { test } from "node:test";

import { REMINDER_INTERVAL_MS, recentReminders } from "../../shared/submit-reminder.ts";

const NOW = Date.UTC(2027, 0, 1);

test("nothing readable remembered holds nothing back", () => {
  for (const saved of [null, "", "nonsense", "null", "7", '{"a":"b"}']) {
    assert.deepEqual(recentReminders(saved, NOW), {});
  }
});

test("a showing holds its own scenario back for the interval, and is then dropped", () => {
  const saved = JSON.stringify({ old: NOW - REMINDER_INTERVAL_MS, recent: NOW - REMINDER_INTERVAL_MS + 1 });
  assert.deepEqual(recentReminders(saved, NOW), { recent: NOW - REMINDER_INTERVAL_MS + 1 });
});
