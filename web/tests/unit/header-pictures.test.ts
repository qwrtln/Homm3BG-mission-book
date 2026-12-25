// Tier 1. The header pictures the start wizard offers: each one is a file of
// the repository, and the search finds them by name.

import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";

import {
  HEADER_PICTURES,
  type HeaderTab,
  headerPictureIn,
  headerPictureLabel,
  searchHeaderPictures,
} from "../../shared/header-pictures.ts";

const ROOT = new URL("../../../", import.meta.url);
const ALL = Object.values(HEADER_PICTURES)
  .flat()
  .flatMap(({ pictures }) => pictures);

function labels(query: string, tab: HeaderTab = "game"): string[] {
  return searchHeaderPictures(tab, query).flatMap(({ pictures }) => pictures.map(({ label }) => label));
}

test("every header picture is a file in the repository, listed once", () => {
  assert.deepEqual(
    ALL.filter(({ path }) => !existsSync(new URL(path, ROOT))).map(({ path }) => path),
    [],
  );
  assert.equal(new Set(ALL.map(({ path }) => path)).size, ALL.length);
});

test("every file in the picture folders is offered", () => {
  for (const folder of ["skills", "spells", "heroes"]) {
    const files = readdirSync(new URL(`assets/images/${folder}/`, ROOT)).map(
      (name) => `assets/images/${folder}/${name}`,
    );
    const offered = ALL.map(({ path }) => path).filter((path) => path.startsWith(`assets/images/${folder}/`));
    assert.deepEqual(offered.sort(), files.sort());
  }
});

test("the search takes the words of a name in any order and case", () => {
  assert.deepEqual(labels("portal TOWN"), ["Town Portal"]);
  assert.deepEqual(labels("anti-magic"), ["Anti-Magic"]);
  assert.deepEqual(
    searchHeaderPictures("game", "fire").map(({ title }) => title),
    ["Skills", "Spells"],
  );
  assert.deepEqual(labels("no such spell"), []);
  assert.equal(labels("").length + labels("", "heroes").length, ALL.length);
  assert.deepEqual(labels("crag", "heroes"), ["Crag Hack"]);
  assert.deepEqual(labels("tarnum castle", "heroes"), ["Tarnum (Castle)"]);
  assert.ok(labels("cove", "heroes").includes("Astra"), "a town's name finds its heroes");
});

test("a picture's name comes back from its path", () => {
  assert.equal(headerPictureLabel("assets/images/spells/fire_wall.png"), "Fire Wall");
  assert.equal(headerPictureLabel("assets/images/heroes/haart_death_knight.png"), "Haart (Death Knight)");
  assert.equal(headerPictureLabel("assets/images/title.png"), "");
});

test("the picture a scenario's header names is found, and no other image", () => {
  const source = (image: string): string => `#scenario(\n  title: [A],\n  image: "${image}",\n)\n`;
  assert.equal(headerPictureIn(source("images/spells/bless.png")), "assets/images/spells/bless.png");
  assert.equal(headerPictureIn(source("images/my_cover.png")), null);
  assert.equal(headerPictureIn("no header here"), null);
});
