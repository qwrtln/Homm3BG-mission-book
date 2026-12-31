// What a check of a scenario's source reports to the editor. book-lint.ts (the
// repository's lint rules), scenario-check.ts (contradictions) and map-check.ts
// (maps with no file) return these.

/** One replacement a fix makes, in offsets into the checked text. */
export interface TextChange {
  from: number;
  to: number;
  insert: string;
}

/** One problem in a scenario's source. Offsets are 0-based into the whole text; `to` is exclusive. */
export interface Finding {
  from: number;
  to: number;
  /** "error" fails the pull request's checks; "warning" is advice and blocks nothing. */
  severity: "error" | "warning";
  /** The rule's name, unique across the checks, e.g. "book-caps". */
  rule: string;
  /** One or two plain sentences: what is wrong and what to do. */
  message: string;
  /** The one-click repair, when there is exactly one right answer. */
  fix?: { label: string; changes: TextChange[] };
}
