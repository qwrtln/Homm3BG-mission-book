// Reads a scenario's .typ source: its `#scenario(...)` header and the
// arguments in it. Only the header is parsed; the rest is Typst's business.

/** One argument of the header call: the text between its delimiters and where that text sits. */
export interface Argument {
  /** the text inside the [ ] or " " */
  content: string;
  /** offset of the text's first character */
  from: number;
  /** offset just past the text */
  to: number;
}

/**
 * The source with every comment blanked out, offsets and line breaks kept.
 * A `//` right after a colon is a web address, as Typst reads it.
 */
export function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\/|(?<![:\\])\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"/g, (match) =>
    match.startsWith('"') ? match : match.replace(/[^\n]/g, " "),
  );
}

/** The offset of the bracket closing the one at `open`, or -1. */
function closing(source: string, open: number): number {
  let depth = 0;
  for (let at = open; at < source.length; at++) {
    if (source[at] === "\\") at++;
    else if (source[at] === "[") depth++;
    else if (source[at] === "]" && --depth === 0) return at;
  }
  return -1;
}

/**
 * The named argument of the source's first `#scenario(...)` call that is not
 * commented out: a content block `[..]`, a string `".."` or a whole number.
 *
 * @returns null when the call or the argument is absent or unfinished
 */
export function headerArgument(source: string, name: "type" | "title" | "image" | "lines"): Argument | null {
  const code = withoutComments(source);
  const call = /#scenario\(/.exec(code);
  if (!call) return null;
  let depth = 0;
  for (let at = call.index + call[0].length; at < code.length; at++) {
    const char = code[at];
    if (char === "[") {
      const end = closing(code, at);
      if (end < 0) return null;
      at = end;
    } else if (char === '"') {
      const string = /^"(?:[^"\\\n]|\\.)*"/.exec(code.slice(at));
      if (!string) return null;
      at += string[0].length - 1;
    } else if (char === "(") depth++;
    else if (char === ")") {
      if (depth-- === 0) return null;
    } else if (depth === 0 && code.startsWith(`${name}:`, at) && !/[\w-]/.test(code[at - 1])) {
      let start = at + name.length + 1;
      while (/\s/.test(code[start] ?? "")) start++;
      const number = /^\d+/.exec(code.slice(start));
      if (number) return { content: number[0], from: start, to: start + number[0].length };
      let end = -1;
      if (code[start] === "[") end = closing(code, start);
      else if (code[start] === '"') {
        const string = /^"(?:[^"\\\n]|\\.)*"/.exec(code.slice(start));
        if (string) end = start + string[0].length - 1;
      }
      if (end < 0) return null;
      return { content: source.slice(start + 1, end), from: start + 1, to: end };
    }
  }
  return null;
}

/** The plain text a short run of Typst markup prints, such as a title. */
export function markupToText(markup: string): string {
  return markup
    .replace(/(?<!\\)#[\w.-]+(\([^()]*\))?/g, "")
    .replace(/---/g, "\u2014")
    .replace(/--/g, "\u2013")
    .replace(/(?<!\\)\\(?=\s|$)|(?<!\\)~/g, " ")
    .replace(/\\(.)|[[\]*_]/g, (_, escaped) => escaped ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Writes a new content for one header argument; the source stays as it is without that argument. */
export function withHeaderArgument(source: string, name: "type" | "title" | "image", content: string): string {
  const argument = headerArgument(source, name);
  return argument ? source.slice(0, argument.from) + content + source.slice(argument.to) : source;
}

/**
 * Plain text made safe inside markup: every sign Typst reads is escaped,
 * the ones that only count at a line's start too. `--` stays, a dash. An
 * empty space keeps the book from reading `:name:` as a glyph; `\:` does not.
 */
export function escapeMarkup(text: string): string {
  return text
    .replace(/[\\#$*_<>@`~[\]]/g, "\\$&")
    .replace(/(?<!:)\/(?=[/*])/g, "\\/")
    .replace(/:(?=[a-z](?:[a-z0-9-]|\\_)*:)/g, ":#h(0pt)")
    .replace(/^[-+/=](?!-)/, "\\$&")
    .replace(/^(\d+)\./, "$1\\.");
}
