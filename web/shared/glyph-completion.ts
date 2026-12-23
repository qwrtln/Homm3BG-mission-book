// What the editor offers while a contributor types a glyph as `:name:`, and
// what it offers on a `.tex` draft: nothing. The names are the files under
// assets/glyphs/, and how often the book uses each comes from
// web/glyph-usage.ts, both read when the app is built.

/** Glyphs every scenario's template already holds: resources and unit tiers. */
export const CORE_GLYPHS = ["gold", "building_materials", "valuables", "bronze", "silver", "golden", "azure"];

// The book swaps these in by itself: -mono for a glyph in the monochrome
// build. A scenario never names one.
const MONO_SUFFIX = /-mono$/;
// Colored variants of a plain glyph. Offered as the plain glyph, and counted
// as it too.
const COLOR_SUFFIX = /(?:-yellow|-red|_gray)$/;
// The variant drawn in the dark theme, where a black glyph does not show.
const DARK_SUFFIX = "-yellow";

// A colon that opens a glyph: not one ending a word, as in "Count:" or "https:".
const OPENING = /(?<![\p{L}\p{N}]):([a-z0-9_-]*)$/iu;

/** Where the cursor sits in a glyph's name, and what a pick writes there. */
export interface GlyphContext {
  /** the name's text before the cursor */
  typed: string;
  /** column where the replaced text starts */
  from: number;
  /** column where the replaced text ends: the cursor, plus any name running on after it */
  to: number;
  /** written after the name: ":" unless one is there */
  close: string;
}

/**
 * The glyph name the cursor is in, read from its line alone.
 *
 * @param line the cursor's whole line
 * @param ch the cursor's column
 * @returns null outside a glyph name
 */
export function glyphContext(line: string, ch: number): GlyphContext | null {
  const match = OPENING.exec(line.slice(0, ch));
  if (!match) return null;
  const after = line.slice(ch);
  const rest = /^[\w-]*/.exec(after)?.[0] ?? "";
  return {
    typed: match[1],
    from: ch - match[1].length,
    to: ch + rest.length,
    close: after.slice(rest.length).startsWith(":") ? "" : ":",
  };
}

/**
 * The glyph a scenario writes for a manifest name: "attack-yellow" is
 * "attack", "arrow_right_gray" is "arrow_right". Null for a name no scenario
 * writes, such as "bronze-mono".
 */
export function plainGlyph(name: string): string | null {
  if (MONO_SUFFIX.test(name)) return null;
  return name.replace(COLOR_SUFFIX, "");
}

/**
 * How well a name matches what was typed, ignoring case: 0 when it starts
 * with it, 1 when it contains it, 2 when its letters appear in order.
 */
export interface GlyphMatch {
  /** lower is better */
  tier: 0 | 1 | 2;
  /** the matched characters of the name */
  indices: number[];
}

/** @returns null when the name does not match */
export function matchGlyph(name: string, typed: string): GlyphMatch | null {
  const lowerName = name.toLowerCase();
  const lowerTyped = typed.toLowerCase();
  const at = lowerName.indexOf(lowerTyped);
  if (at >= 0) {
    return { tier: at === 0 ? 0 : 1, indices: Array.from(lowerTyped, (_, i) => at + i) };
  }
  const indices: number[] = [];
  let from = 0;
  for (const char of lowerTyped) {
    const found = lowerName.indexOf(char, from);
    if (found < 0) return null;
    indices.push(found);
    from = found + 1;
  }
  return { tier: 2, indices };
}

/**
 * The glyph names to offer, best first. The better match comes first, then
 * the glyph the book uses more often. The glyphs preloaded for every scenario
 * (resources and unit tiers) come last in their tier: a contributor has them
 * in the template already.
 *
 * @param manifest every glyph basename
 * @param usage how often the book names each glyph; missing names count zero
 * @returns dark: the variant to draw in the dark theme, when the glyph has one
 */
export function glyphCompletions(
  manifest: readonly string[],
  usage: Readonly<Record<string, number>>,
  typed: string,
): { name: string; indices: number[]; dark: string | null }[] {
  const available = new Set(manifest);
  const counts: Map<string, number> = new Map();
  for (const name of manifest) {
    const plain = plainGlyph(name);
    // A colored variant whose plain glyph does not exist is offered as itself.
    if (plain !== null) counts.set(available.has(plain) ? plain : name, 0);
  }
  for (const [name, count] of Object.entries(usage)) {
    const plain = plainGlyph(name);
    if (plain !== null && counts.has(plain)) counts.set(plain, (counts.get(plain) ?? 0) + count);
  }
  const core = new Set(CORE_GLYPHS);
  return [...counts.keys()]
    .map((name) => ({ name, match: matchGlyph(name, typed) }))
    .filter((entry): entry is { name: string; match: GlyphMatch } => entry.match !== null)
    .sort(
      (a, b) =>
        a.match.tier - b.match.tier ||
        Number(core.has(a.name)) - Number(core.has(b.name)) ||
        (counts.get(b.name) ?? 0) - (counts.get(a.name) ?? 0) ||
        a.name.localeCompare(b.name),
    )
    .map(({ name, match }) => ({
      name,
      indices: match.indices,
      dark: available.has(name + DARK_SUFFIX) ? name + DARK_SUFFIX : null,
    }));
}

/**
 * Every glyph name a source writes as `:name:`, with how often. A size after
 * the name, as in `:might-12:`, counts for the glyph.
 *
 * @param source one .typ file's text
 * @param counts adds to these
 */
export function countGlyphUses(source: string, counts: Map<string, number> = new Map()): Map<string, number> {
  for (const [, name] of source.matchAll(/:([a-z][a-z0-9_-]*?)(?:-\d+)?:/g)) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return counts;
}
