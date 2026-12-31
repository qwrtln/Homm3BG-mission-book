// Tier 1 check of the map names that no file has, and what is offered instead.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { checkMaps, RENAMED_MAPS } from "../../shared/map-check.ts";
import { repoRoot } from "../helpers/repo.ts";

const KNOWN = ["chain_link.png", "random_scenario_medium.png", "arena_2p.png", "arena_3p.png", "obelisk.png"];
const check = (name: string, known = KNOWN) => checkMaps(`Text.\n\n#map("${name}", width: 9cm)\n`, known);

test("a map that exists is no problem, nor is one in a comment or a name from code", () => {
  assert.deepEqual(check("chain_link.png"), []);
  assert.deepEqual(checkMaps('// #map("none.png")\n#map(name, width: 9cm)\n', KNOWN), []);
});

test("the one name that was meant is offered, and the fix writes it", () => {
  const cases = {
    "chain-link.png": "chain_link.png", // other separators
    "Chain_Link.PNG": "chain_link.png", // other case
    "medium.png": "random_scenario_medium.png", // an old name of the book
    "chian_link.png": "chain_link.png", // a typo
    chain_link: "chain_link.png", // no extension
  };
  for (const [wrong, right] of Object.entries(cases)) {
    const source = `#map("${wrong}", width: 9cm)`;
    const [found, ...more] = checkMaps(source, KNOWN);
    assert.equal(more.length, 0);
    assert.equal(found.severity, "error");
    assert.equal(source.slice(found.from, found.to), wrong);
    assert.equal(found.message, `Map "${wrong}" was not found. Perhaps you meant "${right}"?`);
    const [change] = found.fix?.changes ?? [];
    assert.equal(
      source.slice(0, change.from) + change.insert + source.slice(change.to),
      `#map("${right}", width: 9cm)`,
    );
  }
});

test("names that fit equally well are listed, with no fix", () => {
  for (const wrong of ["arena_4p.png", "arena.png"]) {
    const [found] = check(wrong);
    assert.match(found.message, /Perhaps you meant "arena_2p\.png" or "arena_3p\.png"\?$/);
    assert.equal(found.fix, undefined);
  }
});

test("a left out ending offers every name that has one, not only the shortest", () => {
  const [found] = check("trial.png", ["trial_3p.png", "trial_2_4p.png"]);
  assert.match(found.message, /"trial_2_4p\.png" or "trial_3p\.png"\?$/);
});

test("a name like no other sends the contributor to the uploads", () => {
  for (const wrong of ["your_map.png", "x.png", ""]) {
    const [found] = check(wrong);
    assert.match(found.message, /Add it under Maps & images\.$/);
    assert.equal(found.fix, undefined);
  }
});

test("every #map of the same missing file is reported", () => {
  assert.equal(checkMaps('#map("a.png")\n#map("a.png")', KNOWN).length, 2);
});

test("the old names are gone from the book, and the new ones are in it", () => {
  const files = readdirSync(join(repoRoot, "assets/maps"));
  for (const [from, to] of Object.entries(RENAMED_MAPS)) {
    assert.ok(!files.includes(from), `${from} exists`);
    assert.ok(files.includes(to), `${to} is missing`);
  }
});
