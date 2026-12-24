// The glyph names and how often the book's English sources write each, for the
// editor's suggestions. vite.config.ts builds them into the app as
// virtual:glyphs.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { countGlyphUses } from "./shared/glyph-completion.ts";

export interface GlyphCatalog {
  names: string[];
  usage: Record<string, number>;
}

/**
 * Reads the catalog from a checkout of the repository.
 *
 * @param root the repository root
 */
export function glyphCatalog(root: string): GlyphCatalog {
  const names = readdirSync(join(root, "assets/glyphs"))
    .filter((name) => name.endsWith(".svg"))
    .map((name) => name.slice(0, -".svg".length))
    .sort();
  // Tracked files only, and English only: po4a generates the translated/
  // copies from it, and templates/<language>/ holds the templates translated.
  const files = execFileSync("git", ["ls-files", "-z", "--", "*.typ"], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter((path) => path && !path.split("/").includes("translated") && !/^templates\/[a-z]{2}\//.test(path));
  const counts: Map<string, number> = new Map();
  // A source git lists but the checkout lacks, mid-rename, counts for nothing.
  for (const path of files) {
    try {
      countGlyphUses(readFileSync(join(root, path), "utf8"), counts);
    } catch {}
  }
  const known = new Set(names);
  return { names, usage: Object.fromEntries([...counts].filter(([name]) => known.has(name))) };
}
