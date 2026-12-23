import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { addedFiles, COMMON_FILES, namedAssets } from "../../shared/prefetch.ts";

const root = new URL("../../../", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), "utf8");
const exists = (path: string): boolean => existsSync(new URL(path, root));

test("every file fetched for all builds is in the repository", () => {
  assert.deepEqual(
    COMMON_FILES.filter((path) => !exists(path)),
    [],
  );
});

test("the scenarios a book adds are fetched, its own sections are not", () => {
  for (const book of ["main.typ", "draft-scenarios/drafts.typ"]) {
    const added = addedFiles(read(book));
    assert.ok(added.length > 10, book);
    assert.deepEqual(
      added.filter((path) => !exists(path) || path.includes("sections/")),
      [],
      book,
    );
  }
});

test("names the pictures and glyphs of a source", () => {
  const text = [
    '#scenario(image: "images/a.png")',
    '#backdrop("art/b.png") #art("c.png") #map("d.png")',
    "2~:gold: :might-12: :hp:",
    "#game-table(narrow: true) #monolith-arrow(1%, 2%, 3deg)",
  ].join("\n");
  assert.deepEqual(namedAssets(text).sort(), [
    "assets/art/b.png",
    "assets/art/c.png",
    "assets/glyphs/gold.svg",
    "assets/glyphs/might.svg",
    "assets/images/a.png",
    "assets/images/hp.png",
    "assets/images/movement_token_shadow.png",
    "assets/layout/table-background-multicol.jpg",
    "assets/maps/d.png",
  ]);
});

test("guesses only files that exist for the book's scenarios", () => {
  const scenarios = [...addedFiles(read("main.typ")), ...addedFiles(read("draft-scenarios/drafts.typ"))];
  const wrong = scenarios.flatMap((path) => namedAssets(read(path)).filter((asset) => !exists(asset)));
  assert.deepEqual(wrong, []);
});
