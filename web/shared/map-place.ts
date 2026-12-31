// Maps on the PDF that the reader can drag: where the compiler put them,
// which #map command each one is, and the source after a move. shared/map-box.ts
// holds the boxes of a drag.

import type { PageRect } from "./page-diff.ts";

/** One caption of a map: its box on the page, and whether it is the map's own `caption` or a #caption-at in its body. */
export interface PlacedCaption extends PageRect {
  own: boolean;
}

/** One pinned map as lib/book.typ reports it (<map-place>), in PDF points from the page's top-left. */
export interface PlacedMap extends PageRect {
  /** file name under assets/maps/ */
  name: string;
  /** 1-based */
  page: number;
  /** those written with #caption-at in source order, then its own */
  captions: PlacedCaption[];
}

/** Whether every one of the fields is there and a number. */
function hasNumbers<K extends string>(value: unknown, ...keys: K[]): value is Record<K, number> {
  return typeof value === "object" && value !== null && keys.every((key) => Number.isFinite((value as never)[key]));
}

/**
 * Reads what lib/book.typ put under <map-place>, in document order: "map" where
 * a map begins, each #caption-at in it, and the map itself if it is pinned.
 * Skips what does not look like that: a scenario can put anything there.
 */
export function placedMaps(found: unknown): PlacedMap[] {
  const maps: PlacedMap[] = [];
  let labels: Record<"x" | "y" | "width" | "height", number>[] = [];
  for (const record of Array.isArray(found) ? found : []) {
    if (record === "map") labels = [];
    else if (hasNumbers(record, "page", "left", "top", "width", "height")) {
      const { name, caption } = record as { name?: unknown; caption?: unknown };
      const { page, left, top, width, height } = record;
      if (typeof name !== "string") continue;
      const captions: PlacedCaption[] = labels.map((label) => ({
        own: false,
        left: left + (label.x / 100) * width - label.width / 2,
        top: top + (label.y / 100) * height - label.height / 2,
        width: label.width,
        height: label.height,
      }));
      if (hasNumbers(caption, "x", "top", "width", "height")) {
        captions.push({
          own: true,
          left: left + caption.x - caption.width / 2,
          top: top + caption.top,
          width: caption.width,
          height: caption.height,
        });
      }
      maps.push({ name, page, left, top, width, height, captions });
      labels = [];
    } else if (hasNumbers(record, "x", "y", "width", "height")) labels.push(record);
  }
  return maps;
}

/** Offsets in the source: first character and just past the last. */
type Span = readonly [from: number, to: number];

/** A #map command that can be rewritten and moved, from "#map" past its last ")" or "]". */
export interface MapCommand {
  from: number;
  to: number;
  name: string;
  width: Span;
  x: Span;
  y: Span;
  /** the values of each #caption-at in the body; null when they are not plain percentages */
  labels: ({ x: Span; y: Span } | null)[];
  /** the end of the `caption` argument, and the values that place it when they are written; null without a caption */
  caption: { end: number; x: Span | null; y: Span | null } | null;
}

/** What a command stands in: only the first two let it move. */
type Enclosing = "top" | "columns" | "other";

interface Call {
  name: string;
  from: number;
  to: number;
  inside: Enclosing;
  /** within the parentheses: where the arguments start, each comma, and where they end */
  cuts: number[];
}

interface Parsed {
  /** the source with every comment blanked out, offsets and line breaks kept */
  code: string;
  /** the RECORDED commands, and map() calls in code, in source order */
  calls: Call[];
  /** the offsets of the "[" and "]" of every #columns body */
  columns: Span[];
  /** the line starts of the headings at top level or in a #columns body */
  headings: number[];
}

const IDENTIFIER = /[\p{L}_][\p{L}\p{N}_-]*/uy;
const STRING = /"(?:[^"\\\n]|\\.)*"/y;
const STATEMENTS = new Set(["let", "set", "show", "if", "for", "while", "context", "import", "include", "return"]);
const RECORDED = new Set(["map", "pagebreak", "backdrop", "columns", "caption-at"]);

function matchAt(pattern: RegExp, source: string, at: number): string | null {
  pattern.lastIndex = at;
  return pattern.exec(source)?.[0] ?? null;
}

function lineStart(source: string, at: number): number {
  return source.lastIndexOf("\n", at - 1) + 1;
}

/** Whether nothing but spaces stands before an offset on its line. */
function startsLine(source: string, at: number): boolean {
  return source.slice(lineStart(source, at), at).trim() === "";
}

/**
 * Reads as much of Typst as finding commands needs: markup and code, which
 * treat quotes and brackets differently.
 */
function parse(source: string): Parsed {
  const calls: Call[] = [];
  const columns: Span[] = [];
  const headings: number[] = [];
  const comments: Span[] = [];

  const comment = (at: number): number => {
    let end = at;
    if (source.startsWith("//", at)) end = source.indexOf("\n", at);
    else if (source.startsWith("/*", at)) {
      const close = source.indexOf("*/", at + 2);
      end = close < 0 ? -1 : close + 2;
    }
    if (end < 0) end = source.length;
    if (end > at) comments.push([at, end]);
    return end;
  };

  /** @returns the offset of the "]" that closes this markup, or the end */
  const markup = (start: number, inside: Enclosing): number => {
    let depth = 0;
    let at = start;
    while (at < source.length) {
      const char = source[at];
      // A "//" right after a colon is a web address.
      if (char === "/" && source[at - 1] !== ":") {
        const end = comment(at);
        if (end > at) {
          at = end;
          continue;
        }
      }
      if (char === "\\") at += 2;
      else if (char === "`") {
        const fence = matchAt(/`+/y, source, at) as string;
        const close = fence.length === 2 ? at : source.indexOf(fence, at + fence.length);
        at = close < 0 ? source.length : close + fence.length;
      } else if (char === "#") at = expression(at, inside);
      else {
        if (char === "[") depth++;
        else if (char === "]") {
          if (depth === 0 && start > 0) return at;
          depth--;
        } else if (char === "=" && inside !== "other" && depth === 0 && startsLine(source, at)) {
          if (matchAt(/=+\s/y, source, at)) headings.push(lineStart(source, at));
        }
        at++;
      }
    }
    return source.length;
  };

  /**
   * Code from `start`: a bracketed group up to its closing sign, or else a
   * statement up to the end of its line.
   *
   * @returns the offset past it
   */
  const code = (start: number, group: boolean, commas?: number[]): number => {
    let at = start;
    while (at < source.length) {
      const char = source[at];
      const end = char === "/" ? comment(at) : at;
      const string = char === '"' ? matchAt(STRING, source, at) : null;
      const word = matchAt(IDENTIFIER, source, at);
      if (end > at) at = end;
      else if (string) at += string.length;
      else if (word) {
        at += word.length;
        if (word === "map" && source[at] === "(" && source[at - 4] !== ".") at = call("map", at - 3, at, "other");
      } else if (char === "(" || char === "{") at = code(at + 1, true);
      else if (char === "[") at = markup(at + 1, "other") + 1;
      else if (char === ")" || char === "}") return group ? at + 1 : at;
      else if (char === "]" || (!group && (char === "\n" || char === ";"))) return at;
      else {
        if (char === ",") commas?.push(at);
        at++;
      }
    }
    return source.length;
  };

  /** A command's arguments and content blocks, from the offset past its name. */
  const call = (name: string, from: number, start: number, inside: Enclosing): number => {
    const record: Call = { name, from, to: start, inside, cuts: [] };
    if (RECORDED.has(name)) calls.push(record);
    let at = start;
    while (source[at] === "(" || source[at] === "[") {
      if (source[at] === "(") {
        const commas: number[] = [];
        const end = code(at + 1, true, commas);
        if (record.cuts.length === 0) record.cuts = [at + 1, ...commas, end - 1];
        at = end;
      } else {
        const columned = name === "columns" && inside !== "other";
        const close = markup(at + 1, columned ? "columns" : "other");
        if (columned) columns.push([at, close]);
        at = Math.min(close + 1, source.length);
      }
    }
    record.to = at;
    return at;
  };

  const expression = (hash: number, inside: Enclosing): number => {
    const start = hash + 1;
    if (source[start] === "(" || source[start] === "{") return code(start + 1, true);
    if (source[start] === "[") return markup(start + 1, "other") + 1;
    let name = matchAt(IDENTIFIER, source, start);
    if (!name) return start;
    let at = start + name.length;
    if (STATEMENTS.has(name)) return code(at, false);
    while (source[at] === ".") {
      const field = matchAt(IDENTIFIER, source, at + 1);
      if (!field) break;
      name += `.${field}`;
      at += field.length + 1;
    }
    return call(name, hash, at, inside);
  };

  markup(0, "top");
  let blanked = "";
  let last = 0;
  for (const [from, to] of comments) {
    blanked += source.slice(last, from) + source.slice(from, to).replace(/[^\n]/g, " ");
    last = to;
  }
  return { code: blanked + source.slice(last), calls, columns, headings };
}

const LENGTH = String.raw`-?(?:\d+(?:\.\d*)?|\.\d+)(?:cm|mm|pt|in)`;
const AT = new RegExp(String.raw`^\(\s*(${LENGTH})\s*,\s*(${LENGTH})\s*,?\s*\)$`, "d");

interface SourceMap {
  name: string | null;
  /** has an `at`, so lib/book.typ reports it */
  pinned: boolean;
  command: MapCommand | null;
}

/** One argument of a call without the spaces around it, and where it starts. */
function argument(code: string, cuts: readonly number[], index: number): { text: string; start: number } {
  const from = cuts[index] + (index ? 1 : 0);
  const raw = code.slice(from, cuts[index + 1]);
  const text = raw.trim();
  return { text, start: from + raw.indexOf(text) };
}

const PERCENTAGE = /^-?(?:\d+(?:\.\d*)?|\.\d+)%$/;

/** The first two arguments of a #caption-at, when both are plain percentages. */
function readLabel(code: string, { cuts }: Call): { x: Span; y: Span } | null {
  const spans = [0, 1].map((index): Span | null => {
    if (index + 1 >= cuts.length) return null;
    const { text, start } = argument(code, cuts, index);
    return PERCENTAGE.test(text) ? [start, start + text.length] : null;
  });
  const [x, y] = spans;
  return x && y ? { x, y } : null;
}

function readMap({ code, calls }: Parsed, call: Call): SourceMap {
  let name: string | null = null;
  let pinned = false;
  let width: Span | null = null;
  let at: [Span, Span] | null = null;
  let caption: MapCommand["caption"] = null;
  const captionAt: { x: Span | null; y: Span | null } = { x: null, y: null };
  for (let index = 0; index + 1 < call.cuts.length; index++) {
    const { text, start: offset } = argument(code, call.cuts, index);
    const named = /^([\w-]+)\s*:\s*/.exec(text);
    if (!named) {
      if (index === 0 && /^"[^"\\]*"$/.test(text)) name = text.slice(1, -1);
      continue;
    }
    const value = text.slice(named[0].length);
    const start = offset + named[0].length;
    if (named[1] === "width") {
      width = new RegExp(`^${LENGTH}$`).test(value) ? [start, start + value.length] : null;
    } else if (named[1] === "caption") {
      if (value !== "none") caption = { end: start + value.length, x: null, y: null };
    } else if (named[1] === "caption-x") captionAt.x = [start, start + value.length];
    else if (named[1] === "caption-y") captionAt.y = [start, start + value.length];
    else if (named[1] === "at") {
      pinned = value !== "none";
      const found = AT.exec(value)?.indices as Span[] | undefined;
      const [x, y] = (found?.slice(1) ?? []).map(([first, past]): Span => [start + first, start + past]);
      at = found ? [x, y] : null;
    }
  }
  const command =
    call.inside !== "other" && name !== null && width && at
      ? {
          from: call.from,
          to: call.to,
          name,
          width,
          x: at[0],
          y: at[1],
          labels: calls
            .filter((inner) => inner.name === "caption-at" && inner.from > call.from && inner.to < call.to)
            .map((inner) => readLabel(code, inner)),
          caption: caption && { ...caption, ...captionAt },
        }
      : null;
  return { name, pinned, command };
}

function sourceMaps(source: string): SourceMap[] {
  const parsed = parse(source);
  return parsed.calls.filter((call) => call.name === "map").map((call) => readMap(parsed, call));
}

/**
 * Every movable map in source order: at top level or directly in a #columns
 * body, with a literal `at: (length, length)` and a literal width; not in
 * comments, #if, #for or other code.
 */
export function mapCommands(source: string): MapCommand[] {
  return sourceMaps(source).flatMap((map) => map.command ?? []);
}

/**
 * The command of maps[index]: the n-th of its name. Null when the source and
 * the PDF hold different numbers of that name, counting unmovable ones too, or
 * it is not movable.
 */
export function commandFor(source: string, maps: readonly PlacedMap[], index: number): MapCommand | null {
  const name = maps[index]?.name;
  const written = sourceMaps(source).filter((map) => map.pinned && map.name === name);
  if (written.length !== maps.filter((map) => map.name === name).length) return null;
  const nth = maps.slice(0, index).filter((map) => map.name === name).length;
  return written[nth]?.command ?? null;
}

/** A #map or map() call whose file name is a literal. */
interface NamedCall {
  name: string;
  /** the name between its quotes */
  span: Span;
  call: Call;
  code: string;
}

function namedCalls(source: string): NamedCall[] {
  const { code, calls } = parse(source);
  return calls.flatMap((call) => {
    if (call.name !== "map" || call.cuts.length < 2) return [];
    const { text, start } = argument(code, call.cuts, 0);
    if (!/^"[^"\\]*"$/.test(text)) return [];
    return [{ name: text.slice(1, -1), span: [start + 1, start + text.length - 1] as const, call, code }];
  });
}

/** Whether a call draws something on its map: a positional argument after the name, or a content block with text. */
function drawsOnMap({ call, code }: NamedCall): boolean {
  const positional = call.cuts.slice(1, -1).some((_, index) => {
    const { text } = argument(code, call.cuts, index + 1);
    return text !== "" && !/^[\w-]+\s*:/.test(text);
  });
  const block = code.slice((call.cuts.at(-1) as number) + 1, call.to).trim();
  return positional || (block !== "" && block.slice(1, -1).trim() !== "");
}

/** Every file name the source's maps show, once, in source order; comments aside. */
export function namedMaps(source: string): { name: string; labelled: boolean }[] {
  const found = new Map<string, boolean>();
  for (const map of namedCalls(source)) found.set(map.name, found.get(map.name) === true || drawsOnMap(map));
  return [...found].map(([name, labelled]) => ({ name, labelled }));
}

/** Where each map's file name stands between its quotes, in source order; comments aside. */
export function mapNameSpans(source: string): { name: string; from: number; to: number }[] {
  return namedCalls(source).map(({ name, span: [from, to] }) => ({ name, from, to }));
}

/** The source with every map of the file `from` showing `to`. */
export function withMapName(source: string, from: string, to: string): string {
  return rewritten(
    source,
    namedCalls(source)
      .filter(({ name }) => name === from)
      .map(({ span }): [Span, string] => [span, to]),
  );
}

/** The source with each span replaced; the spans do not overlap. */
function rewritten(source: string, edits: [Span, string][]): string {
  return edits
    .sort((a, b) => b[0][0] - a[0][0])
    .reduce((text, [[from, to], value]) => text.slice(0, from) + value + text.slice(to), source);
}

const centimetres = (points: number) => `${Number(((points * 2.54) / 72).toFixed(2))}cm`;

/** A width that differs less than this from the old one is the same, in PDF points. */
const SAME_WIDTH = 0.01;

/**
 * Rewrites `at` in place, in cm, and the width when the box has another one than
 * the map had on the page (`was`): a move must not undo a width written since
 * the PDF. Everything else stays byte for byte.
 */
export function withBox(source: string, command: MapCommand, box: PageRect, was: PageRect): string {
  const edits: [Span, string][] = [
    [command.x, centimetres(box.left + box.width / 2)],
    [command.y, centimetres(box.top + box.height / 2)],
  ];
  if (Math.abs(box.width - was.width) > SAME_WIDTH) edits.push([command.width, centimetres(box.width)]);
  return rewritten(source, edits);
}

/**
 * Whether the source can move a map's caption: the command writes as many
 * captions as the page has, this one with plain percentages.
 */
export function captionMovable(command: MapCommand, map: PlacedMap, index: number): boolean {
  if (command.labels.length !== map.captions.filter(({ own }) => !own).length) return false;
  const caption = map.captions[index];
  if (!caption) return false;
  return caption.own ? command.caption !== null : command.labels[index] !== null;
}

const percentage = (part: number, whole: number) => `${Number(((part / whole) * 100).toFixed(2))}%`;

/** Puts one caption of a map into a box on the map's page; the source as it is when it cannot. */
export function withCaption(source: string, command: MapCommand, map: PlacedMap, index: number, box: PageRect): string {
  if (!captionMovable(command, map, index)) return source;
  const x = percentage(box.left + box.width / 2 - map.left, map.width);
  const edits: [Span, string][] = [];
  if (map.captions[index].own) {
    // Its place in Typst is the middle of its top edge.
    const y = percentage(box.top - map.top, map.height);
    const { end, x: xAt, y: yAt } = command.caption as NonNullable<MapCommand["caption"]>;
    const added = `${xAt ? "" : `, caption-x: ${x}`}${yAt ? "" : `, caption-y: ${y}`}`;
    if (xAt) edits.push([xAt, x]);
    if (yAt) edits.push([yAt, y]);
    if (added) edits.push([[end, end], added]);
  } else {
    const label = command.labels[index] as { x: Span; y: Span };
    edits.push([label.x, x], [label.y, percentage(box.top + box.height / 2 - map.top, map.height)]);
  }
  return rewritten(source, edits);
}

const BLANK_LINES = /^(?:[ \t]*\r?\n)*/;

/** The source without a command, its lines gone too when it has them to itself. */
function without(source: string, from: number, to: number): { text: string; at: number } {
  const start = lineStart(source, from);
  if (!startsLine(source, from) || !/^[ \t\r]*(?:\n|$)/.test(source.slice(to))) {
    return { text: source.slice(0, from) + source.slice(to), at: from };
  }
  const head = source.slice(0, start).trimEnd();
  const after = source.slice(to);
  const tail = after.replace(BLANK_LINES, "");
  const lines = (gap: string) => gap.split("\n").length - 1;
  const blank = lines(source.slice(head.length, start)) > 1 || lines(after.slice(0, after.length - tail.length)) > 1;
  const gap = !head ? "" : !tail.trim() ? "\n" : blank ? "\n\n" : "\n";
  return { text: head + gap + tail, at: head.length };
}

/** Takes away the page at an offset when only comments, backdrops and empty columns are left on it; `gone` says whether it did. */
function withoutEmptyPage(source: string, at: number): { text: string; at: number; gone: boolean } {
  const { code, calls } = parse(source);
  const breaks = calls.filter((call) => call.name === "pagebreak" && call.inside === "top");
  const opening = breaks.filter((call) => call.to <= at).at(-1);
  if (!opening) return { text: source, at, gone: false };
  const end = breaks.find((call) => call.from >= at)?.from ?? source.length;
  const emptied = (call: Call) =>
    call.name === "columns" && call.inside === "top" && /\[\s*\]$/.test(code.slice(call.from, call.to));
  const idle = calls.filter(
    (call) => (call.name === "backdrop" || emptied(call)) && call.from >= opening.to && call.to <= end,
  );
  let rest = "";
  let last = opening.to;
  for (const call of idle) {
    rest += code.slice(last, call.from);
    last = call.to;
  }
  if ((rest + code.slice(last, end)).trim() !== "") return { text: source, at, gone: false };
  const left = [opening, ...idle].reduceRight(({ text }, call) => without(text, call.from, call.to), {
    text: source,
    at,
  });
  return { ...left, gone: true };
}

/** The command's lines put in at an offset, a blank line on either side. */
function inserted(source: string, at: number, command: string, indent: string): string {
  const head = source.slice(0, at).trimEnd();
  const tail = source.slice(at).replace(BLANK_LINES, "");
  const block = command
    .split("\n")
    .map((line) => (line.trim() ? indent + line : ""))
    .join("\n");
  return `${head}${head ? "\n\n" : ""}${block}\n${tail ? `\n${tail}` : ""}`;
}

/** The offsets a command may move to, and whether each follows right after a #columns body. */
function places(source: string): { at: number; afterColumns: number | null }[] {
  const { code, calls, columns, headings } = parse(source);
  const found = [...columns.map(([, close]) => close), ...headings, source.length];
  for (const call of calls) {
    if (call.name !== "pagebreak" || call.inside !== "top") continue;
    if (startsLine(source, call.from)) found.push(lineStart(source, call.from));
    const rest = /[ \t\r]*\n/y;
    const line = matchAt(rest, code, call.to);
    if (line !== null) found.push(call.to + line.length);
  }
  return found.map((at) => {
    const before = code.slice(0, at).trimEnd().length - 1;
    const close = columns.find(([, end]) => end === before)?.[1];
    return { at, afterColumns: close ?? null };
  });
}

/** The sources a move to another page may give. */
export interface Moves {
  /** nearest to the old place first; the caller compiles each until the map lands on the wanted page */
  sources: string[];
  /** the map's old page is gone from them, so every page after it is one lower */
  pageGone: boolean;
}

/**
 * The source with the command, its box written, moved to other places.
 *
 * @param was the map's box on the page before the move
 */
export function movedTo(
  source: string,
  command: MapCommand,
  box: PageRect,
  was: PageRect,
  direction: "earlier" | "later",
): Moves {
  const boxed = withBox(source, command, box, was);
  const end = command.to + boxed.length - source.length;
  const indent = (/[ \t]*/y.exec(source.slice(lineStart(source, command.from))) as RegExpExecArray)[0];
  const block = boxed
    .slice(command.from, end)
    .split("\n")
    .map((line, index) => (index && line.startsWith(indent) ? line.slice(indent.length) : line))
    .join("\n");
  const removed = without(boxed, command.from, end);
  const left = withoutEmptyPage(removed.text, removed.at);
  const { columns } = parse(left.text);
  const sign = direction === "earlier" ? -1 : 1;
  // Going back, the end of a columns body comes before the spot right after it.
  const rank = ({ at, afterColumns }: { at: number; afterColumns: number | null }) =>
    sign < 0 && afterColumns !== null ? afterColumns - 0.5 : at;
  const bare = (text: string) => text.replace(/\s+/g, "");
  // Blank lines between the old place and a spot do not put that spot after it.
  const before = (at: number) => at <= left.at || left.text.slice(left.at, at).trim() === "";
  const results = places(left.text)
    .filter(({ at }) => (sign < 0 ? before(at) : at >= left.at))
    .sort((a, b) => (rank(a) - rank(b)) * sign)
    .map(({ at }) => {
      const inColumns = columns.some(([open, close]) => at > open && at <= close);
      return inserted(left.text, at, block, inColumns ? "  " : "");
    })
    .filter((result) => bare(result) !== bare(boxed));
  return { sources: [...new Set(results)].slice(0, 20), pageGone: left.gone };
}

/** One replacement that turns before into after. */
export function singleEdit(before: string, after: string): { from: number; to: number; insert: string } {
  const shorter = Math.min(before.length, after.length);
  let from = 0;
  while (from < shorter && before[from] === after[from]) from++;
  let kept = 0;
  while (kept < shorter - from && before[before.length - 1 - kept] === after[after.length - 1 - kept]) kept++;
  return { from, to: before.length - kept, insert: after.slice(from, after.length - kept) };
}
