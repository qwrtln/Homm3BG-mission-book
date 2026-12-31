// Tier 1 check of the book's maps: which saved layout goes with which picture,
// and the name a map made from one is staged under.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { freeMapName, layoutPairs } from "../../shared/book-maps.ts";
import { parsePlayerCounts } from "../../shared/upload-names.ts";
import { repoRoot } from "../helpers/repo.ts";

test("a layout is matched by its name, whatever the separators and the case", () => {
  assert.deepEqual(
    layoutPairs(
      ["arcane_artillery_2p.png", "chain_link.png", "trial_by_combat-2.4p.png", "Treasure.png"],
      ["arcane_artillery-2p.map", "chain-link.map", "trial_by_combat-2.4p.map", "treasure.map"],
    ),
    {
      "arcane_artillery_2p.png": "arcane_artillery-2p.map",
      "chain_link.png": "chain-link.map",
      "trial_by_combat-2.4p.png": "trial_by_combat-2.4p.map",
      "Treasure.png": "treasure.map",
    },
  );
});

test("no match, or more than one, is no layout", () => {
  assert.deepEqual(layoutPairs(["a_b.png", "close_p1.png"], ["a-b.map", "a_b.map", "close-1.map", "close.psd"]), {
    "a_b.png": null,
    "close_p1.png": null,
  });
});

test("the book's own folders pair up", (t) => {
  const list = (dir: string) => readdirSync(join(repoRoot, dir));
  const pairs = layoutPairs(
    list("assets/maps").filter((name) => name.endsWith(".png")),
    list("assets/map-files"),
  );
  const layouts = Object.values(pairs).filter((layout) => layout !== null);
  assert.equal(new Set(layouts).size, layouts.length, "one layout went to two pictures");
  assert.equal(pairs["mystical_foreland.png"], "mystical_foreland.map");
  assert.equal(pairs["arcane_artillery_2p.png"], "arcane_artillery_2p.map");
  assert.equal(pairs["chain_link.png"], "chain_link.map");
  assert.equal(pairs["trial_by_combat_2_4p.png"], "trial_by_combat_2_4p.map");
  const without = Object.keys(pairs).filter((name) => pairs[name] === null);
  t.diagnostic(`Pictures without a layout (${without.length}): ${without.sort().join(", ")}`);
});

test("a taken name gets a word before its player counts, which stay readable", () => {
  assert.equal(freeMapName("mine_2p.png", ["other.png"]), "mine_2p.png");
  assert.equal(freeMapName("mine.png", ["Mine.png"]), "mine_new.png");
  assert.equal(freeMapName("mine_2-4p.png", ["mine_2-4p.png", "mine_new_2-4p.png"]), "mine_new2_2-4p.png");
  assert.deepEqual(parsePlayerCounts("mine_new2_2-4p.png"), [2, 3, 4]);
});
