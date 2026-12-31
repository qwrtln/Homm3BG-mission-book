import assert from "node:assert/strict";
import test from "node:test";

import {
  captionMovable,
  commandFor,
  mapCommands,
  movedTo,
  namedMaps,
  type PlacedMap,
  placedMaps,
  singleEdit,
  withBox,
  withCaption,
  withMapName,
} from "../../shared/map-place.ts";

const CM = 72 / 2.54;
const box = { left: 2 * CM, top: 3 * CM, width: 8 * CM, height: 4 * CM };
const boxed = "width: 8cm, at: (6cm, 5cm)";
/** The place on the page of a map 9 cm wide. */
const was = { ...box, width: 9 * CM, height: 4.5 * CM };

const placed = (name: string): PlacedMap => ({ name, page: 1, captions: [], ...box });

const page = (body: string) => `#columns(2)[\n  == One\n\n  Text.\n]\n\n#pagebreak()\n\n${body}`;
const MAP = '#map("a.png", width: 9cm, at: (6cm, 7cm))';
const BACKDROP = '#backdrop("art/x.png", x: 12cm)';
const TWO = page(
  `${BACKDROP}\n\n${MAP}[\n  #caption-at(50%, 112%)[ONE]\n]\n\n#map("b.png", width: 7cm, at: (9cm, 20cm))[\n  #label(5%, 5%)[P1]\n]\n`,
);

test("finds the maps of a page, bodies and all", () => {
  assert.deepEqual(
    mapCommands(TWO).map((command) => command.name),
    ["a.png", "b.png"],
  );
  for (const command of mapCommands(TWO)) {
    const text = TWO.slice(command.from, command.to);
    assert.ok(text.startsWith("#map("));
    assert.ok(text.endsWith("]"));
  }
});

test("a labels body may hold nested brackets and strings with parentheses", () => {
  const command = `${MAP}[\n  #label(50%, 1%, color: rgb(")"))[a [b] ) "]\n  #tag(1%, 2%)[c]\n]`;
  const source = `${command}\n\nAfter.\n`;
  const [found] = mapCommands(source);
  assert.equal(source.slice(found.from, found.to), command);
});

test("leaves out maps in comments, code, other blocks and without literal lengths", () => {
  const sources = [
    `// ${MAP}`,
    `/* ${MAP} */`,
    `#if false [\n  ${MAP}\n]`,
    `#for x in (1, 2) {\n  map("a.png", width: 9cm, at: (6cm, 7cm))\n}`,
    `#align(center)[${MAP}]`,
    `#let m = map("a.png", width: 9cm, at: (6cm, 7cm))`,
    '#map("a.png", width: 50%, at: (6cm, 7cm))',
    '#map("a.png", width: 9cm, at: (50%, 7cm))',
    '#map("a.png", width: 9cm)',
    `\`${MAP}\``,
  ];
  for (const source of sources) assert.deepEqual(mapCommands(source), [], source);
});

test("reads every length unit, after quotes and links in the text", () => {
  const source = `A "quote and #link("https://x.y")[a] // ${MAP}\n#columns(2)[\n  12" x\n  #map("a.png", width: 90mm, at: (1in, -7pt))\n]`;
  assert.equal(mapCommands(source).length, 1);
});

test("pairs a placed map with the n-th command of its name", () => {
  const second = '#map("a.png", width: 3cm, at: (1cm, 1cm))';
  const source = `${MAP}\n\n${second}\n\n#map("b.png", width: 3cm)\n`;
  const maps = [placed("a.png"), placed("a.png")];
  assert.equal(commandFor(source, maps, 1)?.from, source.indexOf(second));
  assert.equal(commandFor(source, maps.slice(1), 0), null);
  assert.equal(commandFor(source, [placed("b.png")], 0), null);
});

test("counts unmovable maps of the name", () => {
  const source = `${MAP}\n#map("a.png", width: 50%, at: (1cm, 1cm))\n`;
  const maps = [placed("a.png"), placed("a.png")];
  assert.ok(commandFor(source, maps, 0));
  assert.equal(commandFor(source, maps, 1), null);
  assert.equal(commandFor(source, maps.slice(1), 0), null);
});

test("writes the box and nothing else", () => {
  const [command] = mapCommands(TWO);
  const after = withBox(TWO, command, box, was);
  assert.equal(after, TWO.replace("width: 9cm, at: (6cm, 7cm)", boxed));
  const edit = singleEdit(TWO, after);
  assert.equal(TWO.slice(0, edit.from) + edit.insert + TWO.slice(edit.to), after);
  assert.ok(edit.insert.length < 30 && edit.to - edit.from < 30);
});

test("a move keeps a width written since the PDF, a resize writes its own", () => {
  const [command] = mapCommands(MAP);
  // The PDF still shows the map 8 cm wide.
  assert.equal(withBox(MAP, command, box, { ...box, left: 0 }), MAP.replace("(6cm, 7cm)", "(6cm, 5cm)"));
  assert.equal(withBox(MAP, command, box, { ...box, width: 5 * CM }), MAP.replace("width: 9cm, at: (6cm, 7cm)", boxed));
});

test("singleEdit copes with repeats and no change", () => {
  for (const [before, after] of [
    ["aaa", "aa"],
    ["aa", "aaa"],
    ["abc", "abc"],
    ["", "x"],
  ]) {
    const { from, to, insert } = singleEdit(before, after);
    assert.equal(before.slice(0, from) + insert + before.slice(to), after);
  }
});

test("a map alone on its page moves back to the end of the columns, its page gone", () => {
  const source = page(`${BACKDROP}\n\n${MAP}[\n  #caption-at(50%, 112%)[ONE]\n]\n`);
  const {
    sources: [first],
    pageGone,
  } = movedTo(source, mapCommands(source)[0], box, was, "earlier");
  assert.equal(pageGone, true);
  assert.ok(!first.includes("#pagebreak()"));
  assert.ok(!first.includes("#backdrop("));
  assert.ok(first.includes("  Text.\n\n  #map("));
  assert.ok(first.includes("\n    #caption-at(50%, 112%)[ONE]\n  ]\n\n]"));
});

test("a page goes too when the map was alone in its columns", () => {
  const source = `One.\n\n#pagebreak()\n\n#columns(2)[\n  ${MAP}\n]\n\n#pagebreak()\n\nTwo.\n`;
  for (const way of ["earlier", "later"] as const) {
    const { sources, pageGone } = movedTo(source, mapCommands(source)[0], box, was, way);
    assert.equal(pageGone, true);
    assert.ok(sources.length > 0);
    for (const result of sources) {
      assert.ok(!result.includes("#columns("), result);
      assert.equal(result.split("#pagebreak()").length, 2, result);
    }
  }
});

test("columns with something else in them stay with their page", () => {
  const source = `One.\n\n#pagebreak()\n\n#columns(2)[\n  Text.\n\n  ${MAP}\n]\n`;
  const { sources, pageGone } = movedTo(source, mapCommands(source)[0], box, was, "earlier");
  assert.equal(pageGone, false);
  for (const result of sources) assert.ok(result.includes("Text."), result);
});

test("a map moves back to the end of plain text, before the break or where it was", () => {
  const moved = MAP.replace("width: 9cm, at: (6cm, 7cm)", boxed);
  for (const after of ["", "\n#pagebreak()\n\nLast.\n"]) {
    const source = `Text.\n\n#pagebreak()\n\n${MAP}\n${after}`;
    const { sources } = movedTo(source, mapCommands(source)[0], box, was, "earlier");
    assert.equal(sources[0], `Text.\n\n${moved}\n${after}`);
  }
});

test("a page with something else on it stays", () => {
  const [command] = mapCommands(TWO);
  const { sources, pageGone } = movedTo(TWO, command, box, was, "earlier");
  assert.equal(pageGone, false);
  assert.ok(sources.length > 0);
  for (const result of sources) {
    assert.ok(result.includes("#pagebreak()"));
    assert.ok(result.includes("#backdrop("));
    assert.equal(mapCommands(result).length, 2);
  }
});

test("moves later, out of the columns and before what follows", () => {
  const source = `#columns(2)[\n  ${MAP}\n\n  == One\n\n  - item\n]\n\n#pagebreak()\n\nEnd.\n`;
  const [command] = mapCommands(source);
  const results = movedTo(source, command, box, was, "later").sources;
  const moved = MAP.replace("width: 9cm, at: (6cm, 7cm)", boxed);
  assert.ok(results[0].includes(`  - item\n\n  ${moved}\n\n]`));
  assert.ok(results.at(-1)?.endsWith(`End.\n\n${moved}\n`));
  assert.equal(new Set(results).size, results.length);
});

test("a page at the end or between two others goes with its backdrop", () => {
  for (const after of ["", "\n#pagebreak()\n\nLast.\n"]) {
    const source = page(`// kept\n#backdrop("art/x.png")\n\n${MAP}\n${after}`);
    const [command] = mapCommands(source);
    for (const result of ["earlier", "later"].flatMap(
      (way) => movedTo(source, command, box, was, way as "earlier" | "later").sources,
    )) {
      assert.ok(!result.includes("#backdrop("), result);
      assert.ok(result.includes("// kept"));
      assert.equal(result.split("#pagebreak()").length - 1, after ? 1 : 0, result);
    }
  }
});

test("gives at most 20 places", () => {
  const source = `${MAP}\n\n${"== H\n\nText.\n\n".repeat(30)}`;
  assert.equal(movedTo(source, mapCommands(source)[0], box, was, "later").sources.length, 20);
});

test("reads the maps and captions the book reports", () => {
  const map = { name: "a.png", page: 2, left: 100, top: 50, width: 200, height: 100, caption: null };
  const label = { x: 50, y: 110, width: 40, height: 8 };
  const own = { x: 50, top: 107, width: 60, height: 14 };
  assert.deepEqual(placedMaps(["map", label, map]), [
    { ...placedAt(map), captions: [{ own: false, left: 180, top: 156, width: 40, height: 8 }] },
  ]);
  assert.deepEqual(placedMaps(["map", { ...map, caption: own }])[0].captions, [
    { own: true, left: 120, top: 157, width: 60, height: 14 },
  ]);
  // A map that is not pinned reports no place, and its captions belong to no other.
  assert.deepEqual(placedMaps(["map", label, "map", map])[0].captions, []);
  assert.deepEqual(placedMaps([null, 3, { page: 1 }, { ...map, left: null }]), []);
  assert.deepEqual(placedMaps(undefined), []);
});

const placedAt = ({ name, page, left, top, width, height }: Omit<PlacedMap, "captions">) => ({
  name,
  page,
  left,
  top,
  width,
  height,
});

test("moves a caption written in the map's body and nothing else", () => {
  const source = page(
    '#map("a.png", width: 9cm, at: (6cm, 7cm))[\n  #label(1%, 2%)[P1]\n  #caption-at(50%, 112.06%)[ONE (1)]\n]\n',
  );
  const map = { ...placed("a.png"), left: 0, top: 0, width: 200, height: 100 };
  const caption = { own: false, left: 80, top: 108, width: 40, height: 8 };
  const command = commandFor(source, [map], 0);
  assert.ok(command);
  const with1 = { ...map, captions: [caption] };
  assert.equal(
    withCaption(source, command, with1, 0, { ...caption, left: 30, top: -14 }),
    source.replace("(50%, 112.06%)", "(25%, -10%)"),
  );
  // The page and the source hold different numbers of captions.
  assert.equal(captionMovable(command, map, 0), false);
  assert.equal(captionMovable(command, { ...map, captions: [caption, caption] }, 0), false);
});

test("moves the caption argument, adding what places it", () => {
  const map = { ...placed("a.png"), left: 0, top: 0, width: 200, height: 100 };
  const caption = { own: true, left: 70, top: 107, width: 60, height: 14 };
  const box = { ...caption, left: 20, top: 120 };
  const moved = (args: string) => {
    const source = page(`#map("a.png", width: 9cm, at: (6cm, 7cm)${args})\n`);
    const command = commandFor(source, [map], 0);
    assert.ok(command);
    return withCaption(source, command, { ...map, captions: [caption] }, 0, box);
  };
  const command = (args: string) => page(`#map("a.png", width: 9cm, at: (6cm, 7cm)${args})\n`);
  assert.equal(moved(", caption: [A, (b)]"), command(", caption: [A, (b)], caption-x: 25%, caption-y: 120%"));
  assert.equal(moved(", caption-x: 43%, caption: [A]"), command(", caption-x: 25%, caption: [A], caption-y: 120%"));
  assert.equal(
    moved(", caption: [A], caption-x: 43%, caption-y: 1%"),
    command(", caption: [A], caption-x: 25%, caption-y: 120%"),
  );
});

test("namedMaps lists each name once, in code too, and says whether labels are drawn on it", () => {
  const source = [
    '#map("a.png", width: 4cm, caption: [A])',
    '// #map("commented.png")',
    "#if true [",
    '  #map("b.png", width: 50%)[ #tag(1%, 2%)[X] ]',
    "]",
    '#map("c.png")[',
    "  // nothing here",
    "]",
    '#map("a.png", width: 3cm, label(1%, 2%)[Y])',
    '`#map("raw.png")`',
  ].join("\n");
  assert.deepEqual(namedMaps(source), [
    { name: "a.png", labelled: true },
    { name: "b.png", labelled: true },
    { name: "c.png", labelled: false },
  ]);
});

test("withMapName changes the name of every command of that file, and nothing else", () => {
  const source = [
    '#map("a.png", width: 4cm, at: (1cm, 2cm), caption: [a.png])',
    '// #map("a.png")',
    '#columns(2)[#map( "a.png" )]',
    '#map("aa.png")',
  ].join("\n");
  assert.equal(
    withMapName(source, "a.png", "mine.png"),
    [
      '#map("mine.png", width: 4cm, at: (1cm, 2cm), caption: [a.png])',
      '// #map("a.png")',
      '#columns(2)[#map( "mine.png" )]',
      '#map("aa.png")',
    ].join("\n"),
  );
});
