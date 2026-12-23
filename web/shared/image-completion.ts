// What the editor offers while a contributor types an image path. A scenario
// names an image in three places, each from its own root: the header's
// `image:` under assets/, `#map(...)` under assets/maps/, and `#picture(...)`
// under assets/. Only files uploaded in this session are offered; the
// repository's own images are already referenced by the scenarios using them.

const IMAGES = "assets/images/";
const MAPS = "assets/maps/";

// Text before the cursor, ending inside the string being typed.
const ARGUMENTS = [
  { kind: "header", pattern: /\bimage:\s*"([^"]*)$/ },
  { kind: "map", pattern: /\bmap\(\s*"([^"]*)$/ },
  { kind: "picture", pattern: /\bpicture\(\s*"([^"]*)$/ },
] as const;

/** The folders each argument takes files from, and the root its path starts at. */
const SOURCES = {
  header: { folders: [IMAGES], root: "assets/" },
  map: { folders: [MAPS], root: MAPS },
  picture: { folders: [MAPS, IMAGES], root: "assets/" },
} as const;

/** Where the cursor sits inside an image argument, if it does. */
export interface CompletionContext {
  kind: keyof typeof SOURCES;
  /** the string's text before the cursor */
  typed: string;
  /** column where the string's text starts */
  from: number;
  /** column where the replaced text ends: the cursor, plus any path running on after it */
  to: number;
}

/**
 * The image argument the cursor is in, read from its line alone.
 *
 * @param line the cursor's whole line
 * @param ch the cursor's column
 * @returns null outside an image argument
 */
export function completionContext(line: string, ch: number): CompletionContext | null {
  const before = line.slice(0, ch);
  for (const { kind, pattern } of ARGUMENTS) {
    const match = pattern.exec(before);
    if (!match) continue;
    const typed = match[1];
    const rest = /^[^"\s)]*/.exec(line.slice(ch));
    return { kind, typed, from: ch - typed.length, to: ch + (rest ? rest[0].length : 0) };
  }
  return null;
}

/**
 * The paths to offer, best first, as the argument writes them. Paths starting
 * with what was typed come before paths merely containing it, ignoring case.
 * A path already typed out in full is not offered again.
 *
 * @param uploadedPaths repository paths of every upload
 */
export function imageCompletions(uploadedPaths: Iterable<string>, context: CompletionContext): string[] {
  const { folders, root } = SOURCES[context.kind];
  const uploaded = [...uploadedPaths];
  const typed = context.typed.toLowerCase();
  const starting: string[] = [];
  const containing: string[] = [];
  for (const dir of folders) {
    for (const path of uploaded.filter((path) => path.startsWith(dir)).sort()) {
      const candidate = path.slice(root.length);
      const lower = candidate.toLowerCase();
      if (lower === typed) continue;
      if (lower.startsWith(typed)) starting.push(candidate);
      else if (lower.includes(typed)) containing.push(candidate);
    }
  }
  return [...starting, ...containing];
}
