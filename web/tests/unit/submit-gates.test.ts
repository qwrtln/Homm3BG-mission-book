import assert from "node:assert/strict";
import { test } from "node:test";
import { mustBeBuilt, submitBlockers } from "../../shared/submit-gates.ts";

// --- mustBeBuilt --------------------------------------------------------------

test("only a new Typst scenario must be saved and built first", () => {
  assert.equal(mustBeBuilt({ mode: "new" }), true);
  assert.equal(mustBeBuilt({ mode: "new", latex: true }), false);
  assert.equal(mustBeBuilt({ mode: "edit" }), false);
});

// --- submitBlockers -----------------------------------------------------------

const saved = { text: "\\section{Valley}", uploads: "assets/maps/v.png:3" };

test("a saved scenario built from its saved copy has no blockers", () => {
  assert.deepEqual(submitBlockers({ dirty: false, building: false, clean: saved, built: { ...saved } }), []);
});

test("a language other than English blocks, and is the only thing named", () => {
  const state = { dirty: true, building: true, clean: saved, built: null };
  assert.deepEqual(submitBlockers({ ...state, language: "pl" }), ["language"]);
  assert.deepEqual(submitBlockers({ dirty: false, building: false, clean: saved, built: saved, language: "en" }), []);
});

test("unsaved changes block", () => {
  assert.deepEqual(submitBlockers({ dirty: true, building: false, clean: saved, built: { ...saved } }), ["unsaved"]);
});

test("a scenario never built is unbuilt", () => {
  assert.deepEqual(submitBlockers({ dirty: false, building: false, clean: saved, built: null }), ["unbuilt"]);
});

test("text saved after the last build is unbuilt", () => {
  const built = { ...saved, text: "\\section{Old}" };
  assert.deepEqual(submitBlockers({ dirty: false, building: false, clean: saved, built }), ["unbuilt"]);
});

test("uploads changed after the last build are unbuilt", () => {
  const built = { ...saved, uploads: "" };
  assert.deepEqual(submitBlockers({ dirty: false, building: false, clean: saved, built }), ["unbuilt"]);
});

test("no saved copy to compare with is unbuilt", () => {
  const built = { ...saved };
  assert.deepEqual(submitBlockers({ dirty: false, building: false, clean: { text: null, uploads: "" }, built }), [
    "unbuilt",
  ]);
  assert.deepEqual(submitBlockers({ dirty: false, building: false, clean: null, built }), ["unbuilt"]);
});

test("a build in progress blocks", () => {
  assert.deepEqual(submitBlockers({ dirty: false, building: true, clean: saved, built: { ...saved } }), ["building"]);
});

test("blockers come in the order unsaved, unbuilt, building", () => {
  assert.deepEqual(submitBlockers({ dirty: true, building: true, clean: saved, built: null }), [
    "unsaved",
    "unbuilt",
    "building",
  ]);
});
