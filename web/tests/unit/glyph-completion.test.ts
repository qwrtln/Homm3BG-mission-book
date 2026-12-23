// Tier 1 check of what the editor offers inside a `:name:`.

import assert from "node:assert/strict";
import test from "node:test";

import { glyphCatalog } from "../../glyph-usage.ts";
import {
  CORE_GLYPHS,
  countGlyphUses,
  glyphCompletions,
  glyphContext,
  matchGlyph,
  plainGlyph,
} from "../../shared/glyph-completion.ts";
import { repoRoot } from "../helpers/repo.ts";

/**
 * The context at the "|" in `marked`, with the "|" taken out.
 *
 * @param marked the text with a "|" marking the cursor
 */
function contextAt(marked: string) {
  const ch = marked.indexOf("|");
  return glyphContext(marked.replace("|", ""), ch);
}

/**
 * The names offered, in order.
 *
 * @param manifest the glyph names
 * @param usage how often each glyph is used
 * @param typed the text typed so far
 */
function names(manifest: string[], usage: Record<string, number>, typed: string) {
  return glyphCompletions(manifest, usage, typed).map(({ name }) => name);
}

test("a colon that opens a glyph offers names, and a pick closes it", () => {
  assert.deepEqual(contextAt("Pay 2~:|"), { typed: "", from: 7, to: 7, close: ":" });
  assert.deepEqual(contextAt("Gain :go|"), { typed: "go", from: 6, to: 8, close: ":" });
  assert.deepEqual(contextAt("Gain :go|ld: now"), { typed: "go", from: 6, to: 10, close: "" });
  assert.equal(contextAt(":bronze::sil|")?.typed, "sil", "right after another glyph");
});

test("a colon that ends a word opens nothing", () => {
  assert.equal(contextAt("Player Count:|"), null);
  assert.equal(contextAt("https:|"), null);
  assert.equal(contextAt("Ilość:|"), null);
  assert.equal(contextAt(":gold:|"), null, "past the closing colon");
  assert.equal(contextAt("Plain text|"), null);
});

test("-mono glyphs are dropped, colored ones stand for their plain glyph", () => {
  assert.equal(plainGlyph("bronze-mono"), null);
  assert.equal(plainGlyph("attack-yellow"), "attack");
  assert.equal(plainGlyph("movement-red"), "movement");
  assert.equal(plainGlyph("arrow_right_gray"), "arrow_right", "gray is a color too");
});

test("matches rank prefix, then substring, then letters in order", () => {
  assert.deepEqual(matchGlyph("gold", "GO"), { tier: 0, indices: [0, 1] });
  assert.deepEqual(matchGlyph("3_gold", "go"), { tier: 1, indices: [2, 3] });
  assert.deepEqual(matchGlyph("morale_positive", "mpo"), { tier: 2, indices: [0, 7, 8] });
  assert.equal(matchGlyph("gold", "dog"), null);
  assert.deepEqual(matchGlyph("gold", ""), { tier: 0, indices: [] });
});

const MANIFEST = [
  "arrow_right",
  "arrow_right_gray",
  "attack",
  "attack-yellow",
  "bronze",
  "bronze-mono",
  "damage",
  "gold",
  "golden",
  "golden-mono",
  "movement",
  "movement-red",
  "movement-yellow",
  "morale_positive",
  "ongoing",
  "orphan-yellow",
];

test("the offered names hide -mono and colored variants", () => {
  const offered = names(MANIFEST, {}, "");
  const variants = offered.filter((name) => /(-mono|-yellow|-red|_gray)$/.test(name));
  assert.deepEqual(variants, ["orphan-yellow"], "a variant without a plain glyph is offered as itself");
});

test("more used glyphs come first, colored uses count for the plain glyph", () => {
  const usage = { attack: 3, damage: 4, "attack-yellow": 2, movement: 1, "movement-red": 9 };
  assert.deepEqual(names(MANIFEST, usage, "").slice(0, 3), ["movement", "attack", "damage"]);
});

test("preloaded glyphs come last in their tier, however often they are used", () => {
  const usage = { gold: 500, golden: 400, bronze: 700, attack: 1 };
  const offered = names(MANIFEST, usage, "");
  assert.deepEqual(offered.slice(-3), ["bronze", "gold", "golden"]);
  assert.ok(CORE_GLYPHS.includes("gold") && CORE_GLYPHS.includes("bronze"));
});

test("a better match beats more uses", () => {
  const usage = { ongoing: 50, gold: 1 };
  assert.deepEqual(names(MANIFEST, usage, "go"), ["gold", "golden", "ongoing"]);
  assert.deepEqual(names(MANIFEST, { morale_positive: 9, movement: 1 }, "mo"), ["morale_positive", "movement"]);
  assert.deepEqual(names(MANIFEST, {}, "mvt"), ["movement"], "letters in order");
  assert.deepEqual(names(MANIFEST, {}, "zzz"), []);
});

test("each offered name carries the characters to mark", () => {
  const [first] = glyphCompletions(MANIFEST, {}, "dmg");
  assert.deepEqual(first, { name: "damage", indices: [0, 2, 4], dark: null });
});

test("a glyph with a yellow variant names it for the dark theme", () => {
  const offered = glyphCompletions(MANIFEST, {}, "");
  assert.equal(offered.find(({ name }) => name === "attack")?.dark, "attack-yellow");
  assert.equal(offered.find(({ name }) => name === "movement")?.dark, "movement-yellow");
  assert.equal(offered.find(({ name }) => name === "arrow_right")?.dark, null);
});

test("uses are counted per :name:, with or without a size", () => {
  const counts = countGlyphUses("Pay :gold: and :gold-14:, gain :attack-yellow:. Count: 2, https://x");
  assert.deepEqual(Object.fromEntries(counts), { gold: 2, "attack-yellow": 1 });
  countGlyphUses(":gold:", counts);
  assert.equal(counts.get("gold"), 3, "adds to the counts it is given");
});

test("the catalog built from the repository offers gold and no -mono glyph", () => {
  const { names: manifest, usage } = glyphCatalog(repoRoot);
  assert.ok(names(manifest, usage, "go").includes("gold"));
  assert.ok(!names(manifest, usage, "").some((name) => name.endsWith("-mono")));
  assert.ok((usage.gold ?? 0) > 0, "the book writes :gold:");
  assert.ok(
    Object.keys(usage).every((name) => manifest.includes(name)),
    "a counted name is not a glyph",
  );
});
