import { flushSync } from "react-dom";
import { isLatexDraft, withScenarioTitle } from "../../shared/build-plan.ts";
import { parseTranslatedPath, withScenarioLanguage } from "../../shared/languages.ts";
import { gitBlobSha } from "../../shared/local-drafts.ts";
import { newScenarioDir, withScenarioKind } from "../../shared/scenario-name.ts";
import { PREVIEW_PATH } from "../../shared/wizard-preview.ts";
import { clearPdf } from "../pdf/view.ts";
import { previewShown, store } from "../store.ts";
import { type BuildOptions, dropBuild, runBuild } from "./build.ts";
import { syncCategoryControl } from "./category.ts";
import { BLANK_TEMPLATES } from "./config.ts";
import { markClean } from "./dirty.ts";
import { readyStatus, sanitizeFilename } from "./dom.ts";
import { cancelScheduledSave, flushDraft, saveDraft } from "./drafts.ts";
import { type EditorApi, getEditor, requireEditor } from "./editor-api.ts";
import { fetchRepoText } from "./files.ts";
import { githubSaveState, resetGithubSaveState, setSaveControlsVisible } from "./github-save-state.ts";
import { setScenarioTitle } from "./header.ts";
import { clearUploads, saveOpenedText, saveText, saveUploads } from "./local-store.ts";
import { offerDraftOverCopy, offerLocalDraft } from "./recovery.ts";
import { clearRoute, endRouteLoading, reflectRoute } from "./route.ts";
import { setStatus } from "./status.ts";
import { resetUploads, restoreUploads } from "./uploads.ts";

/**
 * Whether the welcome screen shows over a scenario left open behind it: its
 * editor, uploads, save target and PDF all kept. Its resume row reads
 * "Currently editing" from the same store field, and clicking it returns here.
 *
 * @returns true while a scenario waits behind the welcome screen
 */
export function isParked(): boolean {
  return store.getState().parked;
}

/**
 * Builds the scenario just opened, without waiting for it: opening ends when
 * the editor is ready. An old .tex draft does not build, and its status stays.
 * Call it last, after any other status.
 */
export function buildOpened(options?: BuildOptions): void {
  store.setState({ previewTookPane: false });
  const { chosenPath } = store.getState();
  if (chosenPath && !isLatexDraft(chosenPath)) void runBuild(options);
}

/**
 * Swaps the welcome screen for the workspace, resolving once the transition
 * has finished so a caller can measure the editor afterwards. Whatever the
 * caller opens next replaces the scenario left behind the welcome screen.
 */
export function showWorkspace(): Promise<void> {
  store.setState({ parked: false });
  return new Promise((resolve) => {
    // Synchronous renders: the welcome screen is hidden and the workspace is in the page when resolve() runs.
    const enter = (): void => {
      // The preview's pane is on screen already, and must not replay its entrance.
      const onScreen = previewShown(store.getState());
      flushSync(() =>
        store.setState((state) => ({
          workspaceShown: true,
          welcomeLeaving: false,
          workspaceEntrance: state.workspaceEntrance + (onScreen ? 0 : 1),
        })),
      );
      setSaveControlsVisible(true);
      endRouteLoading();
      resolve();
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      enter();
      return;
    }
    store.setState({ welcomeLeaving: true });
    setTimeout(enter, 220);
  });
}

/**
 * The opening steps every new scenario shares, whatever its text comes from:
 * the workspace shown, the identity derived from the typed name and the
 * category, the title, the category control and the route set. The editor
 * still holds whatever it held before; the caller puts the text in.
 *
 * @param name what the contributor typed
 * @param category draft-scenarios subdir the new scenario lands in
 */
async function openNewScenario(name: string, category: string): Promise<{ editor: EditorApi; identity: string }> {
  const editor = requireEditor();

  await showWorkspace();
  store.setState({ actionsVisible: true });

  const identity = newScenarioPath(name, category);

  resetGithubSaveState();
  dropBuild();
  store.setState({ chosenPath: identity });
  // Always the typed name: a save must never stay tied to the entry it started from.
  setScenarioTitle(name.trim());
  syncCategoryControl();
  // Not movable until the text is in the editor: a move now would carry
  // whatever the editor held before.
  store.setState({ categoryHold: true });
  reflectRoute();
  store.setState({ buildDisabled: false, downloadDisabled: true }); // Build, or Stop mid-build: both apply
  return { editor, identity };
}

/**
 * The repository path a new scenario with this name is filed at.
 *
 * @param name what the contributor typed
 * @param category one of DRAFT_CATEGORIES
 * @returns "draft-scenarios/<category>/<file>.typ"
 */
export function newScenarioPath(name: string, category: string): string {
  return `${newScenarioDir(category)}/${sanitizeFilename(name)}.typ`;
}

/**
 * Loads a picked entry into the editor and shows the workspace.
 *
 * `name` is mandatory: it becomes the file's identity (build input,
 * autosave key, download filename), replacing the entry's own name.
 *
 * @param path the picked entry's repository path
 * @param name what the contributor typed
 * @param category draft-scenarios subdir the new scenario lands in
 */
export async function commitEntry(path: string, name: string, category: string): Promise<void> {
  const template = BLANK_TEMPLATES.find((t) => t.path === path);
  const entry: ScenarioEntry | TemplateEntry | undefined = template
    ? { path: template.path, title: template.title, isTemplate: true }
    : store.getState().entries.find((e) => e.path === path);
  if (!entry) return;
  const language = template ? template.language : (entry as ScenarioEntry).language;

  // A closed preview's pages must not show while the scenario loads.
  const shownPdf = store.getState();
  if (!shownPdf.lastPdf || shownPdf.pdfPath === PREVIEW_PATH) clearPdf();

  const { editor, identity } = await openNewScenario(name, category);
  setStatus("Loading…");

  const pristineSource = await fetchRepoText(entry.path);

  // A translated copy does not name its language; a draft made from it must.
  const marked = withScenarioLanguage(pristineSource, language);
  // The heading names the kind of the category it is filed under, not its source's.
  const pristine = withScenarioKind(withScenarioTitle(marked, name.trim()), category);
  const local = await offerDraftOverCopy(identity, name.trim(), entry.title, pristine);
  editor.setText(local ? local.text : pristine);
  store.setState({ draftNote: local !== null });
  syncCategoryControl();
  editor.focus();

  resetUploads();
  restoreUploads(local ? local.uploads : []);
  clearPdf();
  markClean(pristine); // a restored autosave differs from this, and says so
  if (local === null) {
    // A replaced draft is gone from the editor; written at once so a crash
    // within the next 400 ms cannot bring it back under this key.
    saveDraft(identity, pristine);
    await saveOpenedText(identity, pristine, await gitBlobSha(pristine));
    await clearUploads(identity);
  }

  setStatus(readyStatus());
  buildOpened();
}

/**
 * Opens a new scenario whose text was made here, by the start wizard, rather
 * than fetched. It exists nowhere else, so it is saved to the local draft at
 * once and counts as unsaved work; the files the wizard collected are staged
 * through the upload popover, which then lists them.
 *
 * @param name what the contributor typed
 * @param category draft-scenarios subdir the new scenario lands in
 * @param source the scenario's complete .typ text
 * @param uploads files to stage, at the paths the text references
 */
export async function commitGeneratedEntry(
  name: string,
  category: string,
  source: string,
  uploads: { path: string; bytes: Uint8Array }[],
): Promise<void> {
  const { editor, identity } = await openNewScenario(name, category);
  editor.setText(source);
  store.setState({ draftNote: false });
  syncCategoryControl();
  editor.focus();

  // In this order: resetUploads() would wipe anything staged before it, and
  // the clean state must see the staged files.
  resetUploads();
  restoreUploads(uploads);
  // The preview's pages stay until the scenario's own build replaces them.
  const { lastPdf, pdfPath } = store.getState();
  const previewed = lastPdf !== null && pdfPath === PREVIEW_PATH;
  if (previewed) store.setState({ pdfPath: identity, buildError: null });
  else clearPdf();
  saveDraft(identity, source);
  await saveText(identity, source);
  await saveUploads(identity, uploads);
  markClean(null); // no clean copy anywhere: the text was never saved anywhere else
  setStatus(readyStatus());
  buildOpened({ quiet: previewed });
}

/**
 * Opens an existing scenario to be changed where it lies: its own path, its
 * own title, no rename. What it opens is the caller's choice (the Mission
 * Book's copy, or an earlier edit branch's), so it arrives as `source`.
 *
 * A locally autosaved copy that differs from `source` is offered before it
 * would replace that copy, so edits left over from a crash or an earlier
 * session are never silently lost.
 *
 * A translated copy is generated from the .po files, so it never opens here.
 *
 * @param path the scenario's repository path
 * @param title
 * @param source the text to put in the editor
 * @param edit what the save must do about an existing edit branch
 * @returns false when the contributor cancelled: nothing opened, the welcome screen stays
 */
export async function openForEdit(
  path: string,
  title: string,
  source: string,
  edit: { startOver: boolean },
): Promise<boolean> {
  // An address can still name one.
  if (parseTranslatedPath(path).language !== "en") {
    clearRoute();
    return false;
  }
  const editor = requireEditor();

  const sourceSha = await gitBlobSha(source);
  const local = await offerLocalDraft(path, title, source, sourceSha);
  if (local.choice === "cancel") {
    clearRoute();
    return false;
  }

  await showWorkspace();
  store.setState({ actionsVisible: true });

  resetGithubSaveState();
  githubSaveState.edit = edit;
  dropBuild();
  store.setState({ chosenPath: path });
  setScenarioTitle(title);
  syncCategoryControl();
  reflectRoute();
  store.setState({ buildDisabled: false, downloadDisabled: true }); // Build, or Stop mid-build: both apply

  const keepLocal = local.choice === "local";
  editor.setText(keepLocal ? local.text : source);
  store.setState({ draftNote: keepLocal });
  editor.focus();

  resetUploads();
  restoreUploads(keepLocal ? local.uploads : []);
  clearPdf();
  if (keepLocal) {
    markClean(source, "");
  } else {
    // Gone from the editor; written at once so a crash within the next 400
    // ms cannot leave the old local text under this key.
    saveDraft(path, source);
    await saveOpenedText(path, source, sourceSha);
    await clearUploads(path);
    markClean();
  }

  setStatus(readyStatus());
  buildOpened();
  return true;
}

/**
 * Leaves the workspace for the welcome screen. The scenario stays open behind
 * it, untouched, until another one is opened: its resume row returns to
 * it. Its autosave is flushed now, as a reload drops what the page holds.
 */
export function showWelcome(): void {
  const { chosenPath } = store.getState();
  cancelScheduledSave();
  const editor = getEditor();
  if (chosenPath && editor) void flushDraft(chosenPath, editor.getText());

  clearRoute();
  store.setState({
    parked: chosenPath !== null,
    actionsVisible: false,
    editBranch: null,
    workspaceShown: false,
    welcomeLeaving: false,
  });
  setSaveControlsVisible(false);
}

/**
 * Returns to the scenario left behind the welcome screen, as it was: the
 * editor, its uploads, its save target and its PDF.
 */
export async function returnToParked(): Promise<void> {
  if (!isParked()) return;
  const editor = requireEditor();
  const { previewTookPane } = store.getState();
  // Before the workspace shows: the preview's pages must not flash in it.
  if (previewTookPane) clearPdf();
  await showWorkspace();
  store.setState({ actionsVisible: true });
  syncCategoryControl();
  reflectRoute();
  editor.focus();
  // The wizard's preview took the pane: the scenario needs its PDF back.
  if (previewTookPane) buildOpened();
}
