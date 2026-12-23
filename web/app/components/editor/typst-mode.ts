// A small Typst highlighter for what scenarios write: markup, the `#` calls
// with their arguments, comments and `:glyph:` names. It colours; it checks
// nothing, the compiler does that.

import { StreamLanguage, type StringStream } from "@codemirror/language";

interface State {
  /** inside a block comment */
  comment: boolean;
  /** how deep in a call's ( ), where the text is code; a [ ] block inside returns to markup */
  stack: ("(" | "[")[];
}

function token(stream: StringStream, state: State): string | null {
  if (state.comment) {
    if (stream.skipTo("*/")) {
      stream.pos += 2;
      state.comment = false;
    } else stream.skipToEnd();
    return "comment";
  }
  if (stream.match("/*")) {
    state.comment = true;
    return "comment";
  }
  // A web address has // right after its colon.
  if (stream.match("//")) {
    if (stream.string[stream.pos - 3] === ":") return null;
    stream.skipToEnd();
    return "comment";
  }
  if (stream.match(/^#[\p{L}_][\w.-]*/u)) {
    if (stream.peek() === "(") {
      stream.next();
      state.stack.push("(");
    }
    return "keyword";
  }
  const code = state.stack.at(-1) === "(";
  if (stream.eat("[")) {
    state.stack.push("[");
    return "bracket";
  }
  if (stream.eat("]")) {
    if (state.stack.at(-1) === "[") state.stack.pop();
    return "bracket";
  }
  if (code) {
    if (stream.match(/^"(?:[^"\\]|\\.)*"?/)) return "string";
    if (stream.eat("(")) {
      state.stack.push("(");
      return "bracket";
    }
    if (stream.eat(")")) {
      state.stack.pop();
      return "bracket";
    }
    if (stream.match(/^-?\d[\d.]*(?:pt|cm|mm|em|%|fr|deg)?/)) return "number";
    if (stream.match(/^[\p{L}_][\w-]*(?=\s*:)/u)) return "propertyName";
    if (stream.match(/^[\p{L}_][\w-]*/u)) return "variableName";
    stream.next();
    return null;
  }
  if (stream.sol() && stream.match(/^\s*=+\s.*/)) return "heading";
  if (stream.match(/^\\./)) return "atom";
  if (stream.match(/^:[a-z][a-z0-9_-]*:/)) return "atom";
  if (stream.match(/^<[\w-]+>/)) return "meta";
  if (stream.match(/^\*[^*\n]+\*/)) return "strong";
  if (stream.match(/^_[^_\n]+_/)) return "emphasis";
  // Plain text up to the next character that may start a token.
  stream.next();
  stream.eatWhile(/[^#\\:<*_[\]/]/);
  return null;
}

export const typst = StreamLanguage.define<State>({
  name: "typst",
  startState: () => ({ comment: false, stack: [] }),
  copyState: (state) => ({ comment: state.comment, stack: [...state.stack] }),
  token,
  languageData: { commentTokens: { line: "//" }, closeBrackets: { brackets: ["{", "[", "("] } },
});
