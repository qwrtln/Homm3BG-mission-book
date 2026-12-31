// Tier 1 check of what the editor offers inside an image argument.

import assert from "node:assert/strict";
import test from "node:test";

import { completionContext, imageCompletions } from "../../shared/image-completion.ts";

/**
 * The context at the "|" in `marked`, with the "|" taken out.
 *
 * @param marked the text with a "|" marking the cursor
 */
function contextAt(marked: string) {
  const ch = marked.indexOf("|");
  return completionContext(marked.replace("|", ""), ch);
}

const UPLOADED = [
  "assets/images/my_scenario.png",
  "assets/maps/my_scenario_2p.png",
  "assets/maps/my_scenario_4p.png",
  "assets/map-files/my_scenario_4p.map",
];

test("the header's image, #map and #picture take paths", () => {
  assert.deepEqual(contextAt('  image: "|",'), { kind: "header", typed: "", from: 10, to: 10 });
  assert.equal(contextAt('#map("my|", width: 8cm)')?.kind, "map");
  assert.equal(contextAt('#align(center, picture("maps/|')?.kind, "picture");
  assert.equal(contextAt('#map("x.png", caption: "|'), null, "the caption is not a path");
  assert.equal(contextAt('image: "x"|'), null, "past the closing quote");
  assert.equal(contextAt('#bitmap("|'), null);
});

test("a pick replaces the whole path the cursor sits in, up to the closing quote", () => {
  const context = contextAt('#map("o|ld.png")');
  assert.deepEqual([context?.from, context?.to], [6, 13]);
});

test("each argument offers its folders, written from its own root", () => {
  const offered = (marked: string) => {
    const context = contextAt(marked);
    assert.ok(context);
    return imageCompletions(UPLOADED, context);
  };
  assert.deepEqual(offered('image: "|'), ["images/my_scenario.png"]);
  assert.deepEqual(offered('#map("|'), ["my_scenario_2p.png", "my_scenario_4p.png"]);
  assert.deepEqual(offered('#picture("|'), [
    "maps/my_scenario_2p.png",
    "maps/my_scenario_4p.png",
    "images/my_scenario.png",
  ]);
});

test("typed text narrows the list, prefix matches first, ignoring case", () => {
  const prefix = contextAt('#map("MY_SCENARIO_4|');
  assert.ok(prefix);
  assert.deepEqual(imageCompletions(UPLOADED, prefix), ["my_scenario_4p.png"]);

  const substring = contextAt('#map("2p|');
  assert.ok(substring);
  assert.deepEqual(imageCompletions(UPLOADED, substring), ["my_scenario_2p.png"]);

  const mixed = contextAt('#picture("images|');
  assert.ok(mixed);
  assert.deepEqual(imageCompletions(["assets/maps/my_images.png", ...UPLOADED], mixed), [
    "images/my_scenario.png",
    "maps/my_images.png",
  ]);
});

test("a path typed out in full is not offered again", () => {
  const context = contextAt('#map("my_scenario_2p.png|")');
  assert.ok(context);
  assert.deepEqual(imageCompletions(UPLOADED, context), []);
});

test("art is offered to #picture and #backdrop, uploads before the book's", () => {
  const offered = (marked: string) => {
    const context = contextAt(marked);
    assert.ok(context);
    return imageCompletions(["assets/art/mine.png"], context, ["bless.png"]);
  };
  assert.deepEqual(offered('#backdrop("|'), ["art/bless.png", "art/mine.png"]);
  assert.deepEqual(offered('#picture("art/mi|'), ["art/mine.png"]);
  assert.deepEqual(offered('#map("|'), []);
});
