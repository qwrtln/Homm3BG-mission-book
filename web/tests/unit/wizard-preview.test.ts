import assert from "node:assert/strict";
import { test } from "node:test";

import { AUTO_BUILD_DELAY_MS } from "../../shared/auto-build.ts";
import { SCENARIO_TEXT } from "../../shared/scenario-text/index.ts";
import { initialWizardFields, type WizardFields } from "../../shared/wizard-fields.ts";
import { PICK_DELAY_MS, type PreviewPanel, panelDelay, previewDelay } from "../../shared/wizard-preview.ts";

const fields = (change: Partial<WizardFields> = {}): WizardFields => ({ ...initialWizardFields(), ...change });
const delay = (before: Partial<WizardFields>, after: Partial<WizardFields>) =>
  previewDelay(fields(before), fields(after));

test("each typed text waits for the typing pause", () => {
  for (const field of ["name", "author", "lore", "units", "victory", "defeat"] as const) {
    assert.equal(delay({}, { [field]: "a" }), AUTO_BUILD_DELAY_MS, field);
  }
  assert.equal(delay({ eventTexts: {} }, { eventTexts: { 2: "a" } }), AUTO_BUILD_DELAY_MS);
  assert.equal(delay({ rules: ["a"] }, { rules: ["ab"] }), AUTO_BUILD_DELAY_MS);
});

test("a pick, and no change, do not wait", () => {
  assert.equal(delay({}, { rounds: 8 }), PICK_DELAY_MS);
  assert.equal(delay({}, { category: "clash" }), PICK_DELAY_MS);
  assert.equal(delay({ lore: "a" }, { lore: "a" }), PICK_DELAY_MS);
});

test("a text and a pick at once wait for the typing pause", () => {
  assert.equal(delay({}, { lore: "a", rounds: 8 }), AUTO_BUILD_DELAY_MS);
});

test("a Round dropped with its text, and a new empty rule field, are picks", () => {
  assert.equal(delay({ eventTexts: { 2: "a", 3: "b" } }, { eventTexts: { 2: "a" } }), PICK_DELAY_MS);
  assert.equal(delay({ rules: ["a"] }, { rules: ["a", ""] }), PICK_DELAY_MS);
});

test("a chip is a pick", () => {
  for (const { ruleChips, eventChips } of Object.values(SCENARIO_TEXT)) {
    assert.equal(delay({ rules: [""] }, { rules: [ruleChips[0]] }), PICK_DELAY_MS);
    assert.equal(delay({ eventTexts: { 2: "a" } }, { eventTexts: { 2: `a\n${eventChips[0]}` } }), PICK_DELAY_MS);
  }
});

const map = { preview: "blob:map", counts: [2], renameText: "a", mapCode: "" };
const panel: PreviewPanel = { header: { preview: "blob:header" }, headerName: "a", maps: [map] };

test("the panel's rename boxes and save strings are typed into", () => {
  assert.equal(panelDelay(panel, { ...panel, headerName: "ab" }), AUTO_BUILD_DELAY_MS);
  assert.equal(panelDelay(panel, { ...panel, maps: [{ ...map, renameText: "ab" }] }), AUTO_BUILD_DELAY_MS);
  assert.equal(panelDelay(panel, { ...panel, maps: [{ ...map, mapCode: "x" }] }), AUTO_BUILD_DELAY_MS);
});

test("a file, a player count and a focused rename box are picks", () => {
  assert.equal(panelDelay({ ...panel, header: null, headerName: "" }, panel), PICK_DELAY_MS);
  assert.equal(panelDelay(panel, { ...panel, maps: [] }), PICK_DELAY_MS);
  assert.equal(panelDelay(panel, { ...panel, maps: [{ ...map, counts: [2, 3] }] }), PICK_DELAY_MS);
  assert.equal(panelDelay({ ...panel, maps: [{ ...map, renameText: null }] }, panel), PICK_DELAY_MS);
});
