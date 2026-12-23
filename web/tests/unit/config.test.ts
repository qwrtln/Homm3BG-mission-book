// Tier 1 unit tests for web/app/modules/config.ts.

import assert from "node:assert/strict";
import test from "node:test";

import { CATEGORY_LABELS, CATEGORY_ORDER, REPO, TEMPLATES } from "../../app/modules/config.ts";

test("every CATEGORY_LABELS value has a place in CATEGORY_ORDER", () => {
  // shared/search.ts sorts groups by CATEGORY_ORDER.indexOf(category), and a label
  // that is missing there sorts to -1, ahead of everything.
  const unordered = Object.values(CATEGORY_LABELS).filter((label) => !CATEGORY_ORDER.includes(label));
  assert.deepEqual(unordered, []);
  assert.equal(new Set(CATEGORY_ORDER).size, CATEGORY_ORDER.length, "no duplicate rank");
});

test("the constants that cross into a URL stay relative to this page", () => {
  assert.equal(REPO, "../repo");
  for (const [kind, template] of Object.entries(TEMPLATES)) {
    assert.ok(template.path.endsWith(".typ"), `${kind} must be a .typ scenario`);
    assert.ok(!template.path.startsWith("/"), `${kind} must not be root-absolute`);
    assert.ok(template.title.length > 0);
  }
});
