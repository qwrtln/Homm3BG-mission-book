// The editor's problems: what breaks the repository's lint rules, what
// contradicts itself in the scenario and which maps have no file, checked after a pause in typing, beside
// the failed build's error. CodeMirror keeps one list of diagnostics, so every
// write of it goes through here.

import bookMaps from "virtual:book-maps";
import { isolateHistory } from "@codemirror/commands";
import { forEachDiagnostic, lintGutter, setDiagnostics } from "@codemirror/lint";
import { type EditorState, type Extension, Transaction } from "@codemirror/state";
import { type EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { lintBook } from "../../../shared/book-lint.ts";
import { isLatexDraft } from "../../../shared/build-plan.ts";
import type { Finding, TextChange } from "../../../shared/finding.ts";
import { checkMaps } from "../../../shared/map-check.ts";
import { checkScenario } from "../../../shared/scenario-check.ts";
import { MAPS_DIR } from "../../../shared/upload-names.ts";
import type { EditorError } from "../../modules/editor-api.ts";
import { store } from "../../store.ts";
import { buildDiagnostic, errorEffect, errorLineMark, type RuleDiagnostic } from "./error-line.ts";

/** The pause in typing after which the text is checked. */
const PAUSE_MS = 500;

/** The file names a #map can use: the book's maps and the uploads. */
function mapFiles(): string[] {
  const uploads = [...store.getState().uploadedFiles.keys()].filter((path) => path.startsWith(MAPS_DIR));
  return [...Object.keys(bookMaps), ...uploads.map((path) => path.slice(MAPS_DIR.length))];
}

/**
 * The findings the editor shows. Trailing whitespace on the cursor's line is
 * left alone: it is there for a moment after every word typed.
 */
function findingsOf(state: EditorState): Finding[] {
  if (isLatexDraft(store.getState().chosenPath)) return [];
  const text = state.doc.toString();
  const cursorLine = state.doc.lineAt(state.selection.main.head).number;
  return [...lintBook(text), ...checkScenario(text), ...checkMaps(text, mapFiles())].filter(
    (found) => found.rule !== "trailing-whitespace" || state.doc.lineAt(found.from).number !== cursorLine,
  );
}

/** Applies fixes as one edit of its own on the undo stack, and checks again. */
function applyFixes(view: EditorView, findings: Finding[]): void {
  const changes: TextChange[] = findings.flatMap((found) => found.fix?.changes ?? []);
  if (changes.length > 0) {
    view.dispatch({ changes, userEvent: "input.fix", annotations: isolateHistory.of("full") });
  }
  refreshProblems(view);
}

/**
 * The buttons of a finding's tooltip. Each checks the text again when pressed,
 * so it never applies offsets of an older text.
 */
function actionsOf(found: Finding, all: Finding[]): RuleDiagnostic["actions"] {
  if (!found.fix) return undefined;
  const { rule } = found;
  const actions = [
    {
      name: found.fix.label,
      apply: (view: EditorView, from: number) =>
        applyFixes(
          view,
          findingsOf(view.state)
            .filter((now) => now.rule === rule && now.from === from)
            .slice(0, 1),
        ),
    },
  ];
  const fixable = all.filter((other) => other.rule === rule && other.fix).length;
  if (fixable > 1) {
    actions.push({
      name: `Fix all ${fixable}`,
      apply: (view: EditorView) =>
        applyFixes(
          view,
          findingsOf(view.state).filter((now) => now.rule === rule),
        ),
    });
  }
  return actions;
}

/** The diagnostics the editor holds now, at their places in the current text. */
function shown(state: EditorState): RuleDiagnostic[] {
  const list: RuleDiagnostic[] = [];
  forEachDiagnostic(state, (diagnostic, from, to) => list.push({ ...(diagnostic as RuleDiagnostic), from, to }));
  return list;
}

const signature = (list: RuleDiagnostic[]): string =>
  list
    .map((d) => `${d.from}:${d.to}:${d.rule}:${d.message}:${d.actions?.map((a) => a.name)}`)
    .sort()
    .join("\n");

/** Replaces the findings, keeping the build's error. */
function show(view: EditorView, findings: RuleDiagnostic[]): void {
  const build = buildDiagnostic(view.state);
  const next = build ? [build, ...findings] : findings;
  // An unchanged list is not set again: that would close an open tooltip.
  if (signature(next) === signature(shown(view.state))) return;
  view.dispatch(setDiagnostics(view.state, next));
}

/** Checks the text now. */
export function refreshProblems(view: EditorView): void {
  const findings = findingsOf(view.state);
  show(
    view,
    findings.map((found) => ({
      from: found.from,
      to: found.to,
      severity: found.severity,
      rule: found.rule,
      message: found.message,
      actions: actionsOf(found, findings),
    })),
  );
}

/**
 * Marks the failed build's line and adds its diagnostic, or removes both with
 * null. The findings stay.
 */
export function markError(view: EditorView, error: EditorError | null): void {
  view.dispatch({ effects: errorEffect(view.state, error) });
  show(
    view,
    shown(view.state).filter((diagnostic) => diagnostic.rule !== "build"),
  );
}

/** @returns every diagnostic in the editor, the build's too, with 1-based lines */
export function problems(view: EditorView): { line: number; rule: string; severity: string }[] {
  return shown(view.state).map(({ from, rule, severity }) => ({
    line: view.state.doc.lineAt(from).number,
    rule,
    severity,
  }));
}

/** Checks after a pause in the edits, and at once when a scenario's text is put in. */
const checker = ViewPlugin.fromClass(
  class {
    private timer: ReturnType<typeof setTimeout> | undefined;
    private readonly view: EditorView;

    constructor(view: EditorView) {
      this.view = view;
      this.schedule(0);
    }

    update(update: ViewUpdate): void {
      // setText() keeps a scenario's text out of the undo history.
      const opened = update.transactions.some(
        (tr) => tr.docChanged && tr.annotation(Transaction.addToHistory) === false,
      );
      const lineOf = (state: EditorState): number => state.doc.lineAt(state.selection.main.head).number;
      if (opened) this.schedule(0);
      else if (update.docChanged || (update.selectionSet && lineOf(update.state) !== lineOf(update.startState))) {
        this.schedule(PAUSE_MS);
      }
    }

    private schedule(delay: number): void {
      clearTimeout(this.timer);
      // Never at once in update(): a view takes no dispatch there.
      this.timer = setTimeout(() => refreshProblems(this.view), delay);
    }

    destroy(): void {
      clearTimeout(this.timer);
    }
  },
);

/** @returns the checker, the lint gutter and the failed build's line mark */
export function diagnostics(): Extension {
  return [errorLineMark(), lintGutter(), checker];
}
