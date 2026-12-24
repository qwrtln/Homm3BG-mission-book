import type { Diagnostic } from "@codemirror/lint";
import { type EditorState, type Extension, RangeSet, StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, GutterMarker, gutterLineClass } from "@codemirror/view";
import type { EditorError } from "../../modules/editor-api.ts";

/** The class of the line a failed build points at; theme.ts colors it. */
export const ERROR_LINE_CLASS = "build-error-line";

/** A diagnostic with the name of the check it came from. */
export interface RuleDiagnostic extends Diagnostic {
  rule: string;
}

/** The failed build's place in the text: its line's start and the columns it underlines. */
interface Spot {
  line: number;
  from: number;
  to: number;
  message: string;
}

const setSpot = StateEffect.define<Spot | null>();

/** Tells the gutter's dot for a failed build from a lint finding's. */
const gutterMark = new (class extends GutterMarker {
  elementClass = "cm-build-error-gutter";
})();

const buildError = StateField.define<Spot | null>({
  create: () => null,
  update(spot, transaction) {
    let next = spot;
    // Mapped through the edits, so the mark stays on its line.
    if (next && transaction.docChanged) {
      const { changes } = transaction;
      const from = changes.mapPos(next.from, 1);
      next = {
        line: transaction.newDoc.lineAt(changes.mapPos(next.line)).from,
        from,
        to: Math.max(from, changes.mapPos(next.to, -1)),
        message: next.message,
      };
    }
    for (const effect of transaction.effects) if (effect.is(setSpot)) next = effect.value;
    return next;
  },
  provide: (field) => [
    EditorView.decorations.from(field, (spot) =>
      spot ? Decoration.set([Decoration.line({ class: ERROR_LINE_CLASS }).range(spot.line)]) : Decoration.none,
    ),
    gutterLineClass.from(field, (spot) => (spot ? RangeSet.of([gutterMark.range(spot.line)]) : RangeSet.empty)),
  ],
});

/** @returns the state field holding the failed build's spot, which marks its line */
export function errorLineMark(): Extension {
  return buildError;
}

/**
 * The effect that marks the failed build's line, or clears the mark.
 *
 * @param error the spot, clamped to the text; null clears
 */
export function errorEffect(state: EditorState, error: EditorError | null): StateEffect<Spot | null> {
  if (error === null) return setSpot.of(null);
  const line = state.doc.line(Math.min(Math.max(error.line, 1), state.doc.lines));
  const column = (at: number): number => line.from + Math.min(Math.max(at, 0), line.length);
  const from = column(error.from);
  return setSpot.of({ line: line.from, from, to: Math.max(from, column(error.to)), message: error.message });
}

/** @returns the failed build's diagnostic over its columns, or null when no build error is marked */
export function buildDiagnostic(state: EditorState): RuleDiagnostic | null {
  const spot = state.field(buildError);
  if (!spot) return null;
  const { from, to, message } = spot;
  return { from, to, message, severity: "error", rule: "build", source: "Build", markClass: "cm-build-error" };
}

/** @returns the 1-based lines carrying the mark */
export function markedLines(view: EditorView): number[] {
  const spot = view.state.field(buildError);
  return spot ? [view.state.doc.lineAt(spot.line).number] : [];
}
