// The files a build will ask for, guessed from the book's sources so they can
// be fetched all at once. The compiler asks for one at a time, and waits for
// each. A wrong guess costs a request, a missed file one wait. Free of the DOM,
// so Node can test it.

/** What every build reads: the two books, their shared sources and page art. */
export const COMMON_FILES: readonly string[] = [
  "main.typ",
  "draft-scenarios/drafts.typ",
  "lib/book.typ",
  "sections/language_metadata.typ",
  "assets/layout/tausta.png",
  "assets/layout/bottom.png",
  "assets/layout/notes_shade.png",
  "assets/layout/section_heading.png",
  "assets/layout/listdot.png",
  "assets/layout/table-background.jpg",
  // The book puts these together by name, so no source spells them out.
  ...["gold", "building_materials", "valuables", "bronze", "silver", "golden"].map((n) => `assets/glyphs/${n}.svg`),
  ...["citadel", "city_hall", "mage_guild", "special_tent", "special_gears"].flatMap((n) => [
    `assets/glyphs/building_${n}.svg`,
    `assets/glyphs/building_${n}-yellow.svg`,
  ]),
];

/**
 * The scenario files a book adds: the compiler reads every one, whatever
 * scenario it builds. A sections/ file is read only by the whole book.
 */
export function addedFiles(book: string): string[] {
  return [...book.matchAll(/\badd\("([^"]+)"\)/g)]
    .map(([, path]) => `${path}.typ`)
    .filter((path) => !path.includes("sections/"));
}

/** The pictures and glyphs a source names, as paths from the repository root. */
export function namedAssets(source: string): string[] {
  const found = new Set<string>();
  // Two files the book names by itself: a narrow table's background, and the
  // shadow under a monolith arrow.
  if (/\bnarrow:\s*true/.test(source)) found.add("assets/layout/table-background-multicol.jpg");
  if (source.includes("monolith-arrow(")) found.add("assets/images/movement_token_shadow.png");
  for (const [, name] of source.matchAll(/(?<=:)([a-z][a-z0-9_-]*?)(?:-\d+)?(?=:)/g)) {
    found.add(name === "hp" || name === "population_token" ? `assets/images/${name}.png` : `assets/glyphs/${name}.svg`);
  }
  for (const [, call, name] of source.matchAll(/(?:\b(art|map)\(\s*)?"([^"\n]+\.(?:png|jpg|svg))"/g)) {
    if (name.startsWith("/")) found.add(name.slice(1));
    else if (call === "art") found.add(`assets/art/${name}`);
    else if (name.includes("/")) found.add(`assets/${name}`);
    else found.add(`assets/maps/${name}`);
  }
  return [...found];
}
