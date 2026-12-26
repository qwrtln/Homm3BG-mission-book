import { untilAborted } from "../../shared/abort.ts";
import {
  atScenarioPath,
  builtStatus,
  diagnosticsLog,
  errorSpot,
  firstError,
  isLatexDraft,
  planBuild,
} from "../../shared/build-plan.ts";
import { downloadPhase } from "../../shared/download-progress.ts";
import { errorMessage, errorTrace } from "../../shared/errors.ts";
import { scenarioLanguage } from "../../shared/languages.ts";
import { pageArchiveName, pageImageName } from "../../shared/page-images.ts";
import type { TextRun } from "../../shared/page-match.ts";
import { projectArchiveName, projectEntries } from "../../shared/project-file.ts";
import { uploadsSignature } from "../../shared/unsaved.ts";
import { warmPdfJs } from "../pdf/pdfjs.ts";
import {
  clearErrorLine,
  clearPdf,
  renderPngPages,
  showError,
  showPdf,
  showPdfLoading,
  showPdfMessage,
} from "../pdf/view.ts";
import { previewShown, store } from "../store.ts";
import { basenameNoExt, LATEX_DRAFT_NOTICE } from "./dom.ts";
import { offerDownloadCallout } from "./download-callout.ts";
import { requireEditor } from "./editor-api.ts";
import { type CompileJob, type CompileResult, compile, engineReady, ensureEngine, restartEngine } from "./engine.ts";
import { setBuilding, setBuildPhase, setStatus } from "./status.ts";

// client-zip is imported lazily, by the first project download or PNG export of
// more than one page, so a session with neither never fetches its chunk.
type ClientZipModule = typeof import("client-zip");

let clientZipReady: Promise<ClientZipModule> | null = null;

function loadClientZip(): Promise<ClientZipModule> {
  clientZipReady ??= import("client-zip").catch((error) => {
    clientZipReady = null; // let the next export try again
    throw error;
  });
  return clientZipReady;
}

// Set while a PNG export runs. A build that ends meanwhile re-enables
// Download (showPdf), so the menu alone cannot keep a second export out.
let exporting = false;

// Each scenario's pages' text at its last good build, by repository path. The
// next build marks on its pages what changed since.
const textByScenario = new Map<string, TextRun[][]>();

/**
 * Reports a build step twice: short on the PDF pane, where the reader looks,
 * and in full in the status bar.
 *
 * @param short
 * @param full the status bar's wording, when it differs
 */
function reportPhase(short: string, full: string = short): void {
  setBuildPhase(short);
  setStatus(full, { spinning: true });
}

/** How long a quiet build runs before the page shows it, in ms. */
const QUIET_MS = 300;

export interface BuildOptions {
  /** Shows no progress and keeps the last error up, unless the build takes long: for builds nobody pressed. */
  quiet?: boolean;
}

/** What one build is made from. */
interface BuildInputs {
  path: string;
  text: string;
  uploads: string;
}

// The running build; null when none runs. A dropped one ends without a trace.
let running: { controller: AbortController; dropped: boolean } | null = null;
// The build to run after it. At most one: it reads the editor when it starts.
let next: BuildOptions | null = null;
// Settles once the running build and the one after it have ended.
let builds: Promise<void> = Promise.resolve();
// What the last build that started was made from, whatever came of it.
let lastInputs: BuildInputs | null = null;

/** What the wizard's preview builds. */
export interface PreviewInputs {
  path: string;
  text: string;
  uploads: Map<string, Uint8Array>;
}

// Set by modules/wizard-preview.ts, which imports this module.
let readPreview: () => PreviewInputs | null = () => null;

/** Says where a build gets its inputs while the wizard's preview shows. */
export function setPreviewInputs(read: () => PreviewInputs | null): void {
  readPreview = read;
}

/** The path, text and uploads of a build started now: the preview's while it shows, else the editor's. */
function buildSource(): PreviewInputs | null {
  const state = store.getState();
  if (previewShown(state)) return readPreview();
  const { chosenPath, uploadedFiles } = state;
  if (!chosenPath) return null;
  return { path: chosenPath, text: requireEditor().getText(), uploads: uploadedFiles };
}

/** What a build started now would be made from; null with nothing to build. */
function currentInputs(): BuildInputs | null {
  const source = buildSource();
  return source && { path: source.path, text: source.text, uploads: uploadsSignature(source.uploads) };
}

/** Drops the page text kept for a path, so its next build marks no changes. */
export function forgetPageText(path: string): void {
  textByScenario.delete(path);
}

/** Whether the scenario differs from what the last build, good, failed or stopped, was made from. */
export function needsBuild(): boolean {
  const now = currentInputs();
  if (!now || isLatexDraft(now.path)) return false;
  return now.path !== lastInputs?.path || now.text !== lastInputs.text || now.uploads !== lastInputs.uploads;
}

/**
 * Stops the running build, if any. The build ends at once with the PDF pane
 * as it was before Build was pressed.
 */
export function stopBuild(): void {
  next = null;
  running?.controller.abort();
  if (!running?.dropped) return;
  // Only a build waiting for a dropped one to end is on the page: nothing of its own runs yet.
  if (!store.getState().lastPdf) clearPdf();
  setStatus("Build stopped.");
  setBuilding(false);
}

/**
 * Forgets the running build, if any: it writes nothing more to the page. Call
 * it before another scenario takes the editor. The compiler finishes the job
 * it has, which is faster than starting a new one.
 */
export function dropBuild(): void {
  next = null;
  if (!running) return;
  running.dropped = true;
  if (store.getState().building) setBuilding(false);
}

/**
 * Compiles whatever is in the editor, with the uploads. stopBuild() ends it
 * early. While a build runs, this one waits for its end; pressing Build again
 * during a build that shows does nothing.
 *
 * @returns once no build is left to run, this one or one it waits behind
 */
export async function runBuild({ quiet = false }: BuildOptions = {}): Promise<void> {
  const { building } = store.getState();
  const path = buildSource()?.path;
  if (!path) return;
  if (isLatexDraft(path)) {
    if (!quiet) setStatus(LATEX_DRAFT_NOTICE);
    return;
  }
  if (running) {
    if (building && !quiet && !running.dropped) return;
    next = { quiet: quiet && (next?.quiet ?? true) };
    if (!quiet && !building) showProgress();
    return builds;
  }
  next = { quiet };
  builds = buildAll();
  return builds;
}

/** Runs the next build, and whichever is asked for meanwhile. */
async function buildAll(): Promise<void> {
  while (next) {
    const options: BuildOptions = next;
    next = null;
    await buildOnce(options);
  }
}

/** The compiler's job for one scenario's text and uploads. */
function jobFor(path: string, text: string, uploads: ReadonlyMap<string, Uint8Array>): CompileJob {
  const plan = planBuild(path, scenarioLanguage(text));
  const files: CompileJob["files"] = [...uploads]
    .filter(([upload]) => upload !== plan.source)
    .map(([upload, content]) => ({ path: upload, content }));
  files.push({ path: plan.source, content: text });
  return { ...plan, files };
}

/** Compiles the open scenario with another text, and shows nothing of it. Null with no scenario open. */
export async function compileText(text: string): Promise<CompileResult | null> {
  const { chosenPath, uploadedFiles } = store.getState();
  if (!chosenPath) return null;
  await ensureEngine();
  return compile(jobFor(chosenPath, text, uploadedFiles));
}

/** Shows that a build runs. The last PDF stays readable meanwhile; with none, the pane says why it waits. */
function showProgress(): void {
  if (!store.getState().building) setBuilding(true);
  const phase = downloadPhase(store.getState().download) ?? (engineReady() ? "Compiling…" : "Starting the compiler…");
  if (!store.getState().lastPdf && store.getState().pdfPane.kind !== "loading") showPdfLoading(phase);
  reportPhase(phase);
}

// Downloads move on while a build waits for them.
store.subscribe((current, previous) => {
  if (current.building && current.download !== previous.download) showProgress();
});

/** A preview that does not compile keeps its last good pages, and says why it waits. */
function showPreviewWaits(reason: string): void {
  if (!store.getState().lastPdf) showPdfMessage("The preview appears once your answers build.");
  setStatus(`The preview waits: ${reason}`, { tone: "bad" });
}

/** One build, from the editor's text or the wizard's answers to the pages on screen. */
async function buildOnce({ quiet = false }: BuildOptions): Promise<void> {
  const from = buildSource();
  if (!from) return;
  const { path: chosenPath, text: source } = from;
  // The preview has no editor: nothing here may reach for one.
  const preview = previewShown(store.getState());
  const inputs: BuildInputs = { path: chosenPath, text: source, uploads: uploadsSignature(from.uploads) };
  // The time the status bar gives is the one the reader waits: from here to the new pages.
  const started = performance.now();
  warmPdfJs().catch(() => {}); // the PDF pane reports a failure when it opens the PDF
  // One snapshot of text and uploads: an upload changed mid-build must not
  // reach this compile, or the PDF would not match the proof it records.
  const uploads = new Map(from.uploads);
  const controller = new AbortController();
  const { signal } = controller;
  lastInputs = inputs;
  const build = { controller, dropped: false };
  running = build;
  const quietTimer = quiet ? setTimeout(() => build.dropped || showProgress(), QUIET_MS) : undefined;
  if (!quiet) {
    store.setState({ buildError: null });
    if (!preview) clearErrorLine();
    showProgress();
  }
  try {
    // A stop here leaves the compiler warming: page load started it, not this build.
    await untilAborted(ensureEngine(), signal);

    if (build.dropped) return;
    if (store.getState().building) showProgress();
    const job = jobFor(chosenPath, source, uploads);

    // Only the worker can end a compile, so a stop from here on ends it.
    signal.addEventListener("abort", restartEngine, { once: true });
    const result = await untilAborted(compile(job), signal);
    signal.removeEventListener("abort", restartEngine);

    if (build.dropped) return;
    const diagnostics = atScenarioPath(result.diagnostics, job.source, chosenPath);

    if (result.pdf) {
      store.setState({ buildError: null });
      if (!preview) clearErrorLine();
      const pdf = new Blob([result.pdf as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
      await showPdf(pdf, source, {
        // The editor's builds take the path open when the pages arrive; the preview has its own.
        path: preview ? chosenPath : undefined,
        uploads: inputs.uploads,
        maps: result.maps,
        before: textByScenario.get(chosenPath),
        onText: (text) => textByScenario.set(chosenPath, text),
      });
      if (build.dropped) return;
      const seconds = Number(((performance.now() - started) / 1000).toFixed(1));
      // The preview's text stays the same from pick to pick.
      const done = preview ? "Preview up to date." : builtStatus(store.getState().pdfPageCount, seconds);
      setStatus(done, { tone: "ok" });
    } else if (preview) {
      showPreviewWaits(firstError(diagnostics) || "the compiler named no error.");
    } else {
      // A last good PDF stays on screen, and downloadable, above the error.
      if (!store.getState().lastPdf) showPdfMessage("The build failed. See the error below.");
      showError(
        {
          firstError: firstError(diagnostics),
          errorSpot: errorSpot(diagnostics, chosenPath, source),
          log: diagnosticsLog(diagnostics),
        },
        source,
      );
      setStatus("Build failed.", { tone: "bad" });
    }
  } catch (error) {
    if (build.dropped) return;
    if (signal.aborted) {
      // A stop is not a failure: the pane goes back to what it showed before.
      if (!store.getState().lastPdf) clearPdf();
      setStatus("Build stopped.");
      return;
    }
    if (preview) {
      showPreviewWaits(errorMessage(error));
      return;
    }
    if (!store.getState().lastPdf) showPdfMessage("The build failed. See the error below.");
    showError({ firstError: `Unexpected error: ${errorMessage(error)}`, log: errorTrace(error) });
    setStatus("Build failed.", { tone: "bad" });
  } finally {
    clearTimeout(quietTimer);
    running = null;
    // A dropped build has left the page already; what shows is the next one's.
    if (!build.dropped && store.getState().building) setBuilding(false);
  }
}

/**
 * Saves a blob to disk through a temporary, clicked `<a download>`. The
 * object URL is revoked right after the click starts the save.
 *
 * @param blob
 * @param name
 */
function saveBlob(blob: Blob, name: string): void {
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Not at once: a browser still reading the blob would cancel the download.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Renders the shown PDF to PNG and saves the pages: one PNG file when there
 * is only one page, a zip of them when there are more. Download stays
 * disabled for the run, and is re-enabled afterwards only if a PDF is still
 * shown — a build or a scenario switch during the export may have cleared it.
 *
 * @param blob captured up front, so a later build cannot change what this run exports
 * @param stem the download's base name, without extension
 */
async function exportPng(blob: Blob, stem: string): Promise<void> {
  exporting = true;
  store.setState({ downloadDisabled: true });
  try {
    const pages = await renderPngPages(blob, {
      onPage: (page, total) => setStatus(`Rendering page ${page} of ${total}…`, { spinning: true }),
    });
    let name: string;
    if (pages.length === 1) {
      name = pageImageName(stem, 1);
      saveBlob(new Blob([pages[0] as Uint8Array<ArrayBuffer>], { type: "image/png" }), name);
    } else {
      const files = pages.map((bytes, index) => ({ name: pageImageName(stem, index + 1), input: bytes }));
      name = pageArchiveName(stem);
      await saveZip(files, name);
    }
    setStatus(`Saved ${name}.`, { tone: "ok" });
  } catch (error) {
    console.error("The PNG export failed:", error);
    setStatus(`The PNG export failed: ${errorMessage(error)}`, { tone: "bad" });
  } finally {
    exporting = false;
    store.setState({ downloadDisabled: !store.getState().lastPdf });
  }
}

/** Saves entries as one zip file. */
async function saveZip(files: { name: string; input: Uint8Array }[], name: string): Promise<void> {
  const { downloadZip } = await loadClientZip();
  const zipBlob = await downloadZip(files).blob();
  const typed = zipBlob.type === "application/zip" ? zipBlob : new Blob([zipBlob], { type: "application/zip" });
  saveBlob(typed, name);
}

/** The Build button's action: Stop while a build runs, Build PDF otherwise. */
export function toggleBuild(): void {
  if (store.getState().building) stopBuild();
  else runBuild();
}

/** Download > LaTeX source: saves an old draft's text. */
export function downloadSource(): void {
  const { chosenPath } = store.getState();
  if (!chosenPath) return;
  const text = requireEditor().getText();
  saveBlob(new Blob([text], { type: "text/plain" }), chosenPath.split("/").pop() as string);
}

/** Download > Project (.zip): saves the editor's text and the uploads. Needs no PDF. */
export async function downloadProject(): Promise<void> {
  const { chosenPath, categoryHold, uploadedFiles } = store.getState();
  // While held, the editor still has the previous scenario's text.
  if (!chosenPath || categoryHold) return;
  const name = projectArchiveName(basenameNoExt(chosenPath));
  try {
    // Read before the first await: a later edit or switch must not reach this file.
    const entries = projectEntries(chosenPath, requireEditor().getText(), uploadedFiles);
    await saveZip(
      entries.map(({ path, bytes }) => ({ name: path, input: bytes })),
      name,
    );
    setStatus(`Saved ${name}.`, { tone: "ok" });
    offerDownloadCallout("project");
  } catch (error) {
    console.error("The project download failed:", error);
    setStatus(`The project download failed: ${errorMessage(error)}`, { tone: "bad" });
  }
}

/** Download > PDF: saves the shown PDF. */
export function downloadPdf(): void {
  // Named after the scenario the PDF shows: a published PDF is the
  // original's, not the renamed copy's.
  const { lastPdf, pdfPath, chosenPath } = store.getState();
  const path = pdfPath ?? chosenPath;
  if (!lastPdf || !path) return;
  saveBlob(lastPdf, `${basenameNoExt(path)}.pdf`);
  offerDownloadCallout("pdf");
}

/** Download > PNG: saves the shown PDF's pages as PNG. */
export function downloadPng(): void {
  const { lastPdf, pdfPath, chosenPath } = store.getState();
  const path = pdfPath ?? chosenPath;
  if (exporting || !lastPdf || !path) return;
  exportPng(lastPdf, basenameNoExt(path));
}
