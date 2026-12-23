import { untilAborted } from "../../shared/abort.ts";
import {
  builtStatus,
  diagnosticsLog,
  errorSpot,
  firstError,
  isLatexDraft,
  planBuild,
} from "../../shared/build-plan.ts";
import { errorMessage, errorTrace } from "../../shared/errors.ts";
import { changedRects, type PageRect } from "../../shared/page-diff.ts";
import { pageArchiveName, pageImageName } from "../../shared/page-images.ts";
import type { TextRun } from "../../shared/page-match.ts";
import { uploadsSignature } from "../../shared/unsaved.ts";
import { documentText } from "../pdf/page-text.ts";
import {
  clearErrorLine,
  clearPdf,
  renderPngPages,
  showError,
  showPdf,
  showPdfLoading,
  showPdfMessage,
} from "../pdf/view.ts";
import { store } from "../store.ts";
import { basenameNoExt, LATEX_DRAFT_NOTICE } from "./dom.ts";
import { requireEditor } from "./editor-api.ts";
import { type CompileJob, compile, engineReady, ensureEngine, restartEngine } from "./engine.ts";
import { setBuilding, setBuildPhase, setStatus } from "./status.ts";

// client-zip is imported lazily, when the first PNG export with more than one
// page runs, so a session that exports no PNG, or exports only one page,
// never fetches its chunk.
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
 * Where on the new PDF's pages the words changed since the scenario's last
 * build. Empty when there is nothing to compare against or to read: the marks
 * are a courtesy, never a failure.
 */
async function changeMarks(path: string, pdf: Blob): Promise<Map<number, PageRect[]>> {
  const before = textByScenario.get(path);
  try {
    const after = await documentText(pdf);
    textByScenario.set(path, after);
    return before ? changedRects(before, after) : new Map();
  } catch (error) {
    console.warn("The pages' text could not be read:", error);
    textByScenario.delete(path);
    return new Map();
  }
}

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

// The running build's controller; null when no build runs.
let buildController: AbortController | null = null;

/**
 * Stops the running build, if any. The build ends at once with the PDF pane
 * as it was before Build was pressed.
 */
export function stopBuild(): void {
  buildController?.abort();
}

/** Compiles whatever is in the editor, with the uploads. stopBuild() ends it early. */
export async function runBuild(): Promise<void> {
  const { building, chosenPath } = store.getState();
  if (building || !chosenPath) return;
  if (isLatexDraft(chosenPath)) {
    setStatus(LATEX_DRAFT_NOTICE);
    return;
  }
  const editor = requireEditor();
  const controller = new AbortController();
  const { signal } = controller;
  buildController = controller;
  setBuilding(true);
  store.setState({ buildError: null });
  clearErrorLine();
  // The last PDF stays readable while this builds; with none, the pane says why it waits.
  const firstPhase = engineReady() ? "Compiling…" : "Waiting for the compiler…";
  if (!store.getState().lastPdf) showPdfLoading(firstPhase);
  setBuildPhase(firstPhase);
  try {
    if (!engineReady()) setStatus("Downloading the compiler (first time only)…", { spinning: true });
    // A stop here leaves the compiler warming: page load started it, not this build.
    await untilAborted(ensureEngine(), signal);

    reportPhase("Compiling…");
    // One snapshot of text and uploads: an upload changed mid-build must not
    // reach this compile, or the PDF would not match the proof it records.
    const source = editor.getText();
    const uploads = new Map(store.getState().uploadedFiles);
    const files: CompileJob["files"] = [...uploads]
      .filter(([path]) => path !== chosenPath)
      .map(([path, content]) => ({ path, content }));
    files.push({ path: chosenPath, content: source });

    const started = performance.now();
    // Only the worker can end a compile, so a stop from here on ends it.
    signal.addEventListener("abort", restartEngine, { once: true });
    const result = await untilAborted(compile({ ...planBuild(chosenPath), files }), signal);
    signal.removeEventListener("abort", restartEngine);
    const seconds = Number(((performance.now() - started) / 1000).toFixed(1));

    if (result.pdf) {
      const pdf = new Blob([result.pdf as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
      const changes = await untilAborted(changeMarks(chosenPath, pdf), signal);
      await showPdf(pdf, source, { changes, uploads: uploadsSignature(uploads) });
      setStatus(builtStatus(store.getState().pdfPageCount, seconds), { tone: "ok" });
    } else {
      // A last good PDF stays on screen, and downloadable, above the error.
      if (!store.getState().lastPdf) showPdfMessage("The build failed. See the error below.");
      showError(
        {
          firstError: firstError(result.diagnostics),
          errorSpot: errorSpot(result.diagnostics, chosenPath, source),
          log: diagnosticsLog(result.diagnostics),
        },
        source,
      );
      setStatus("Build failed.", { tone: "bad" });
    }
  } catch (error) {
    if (signal.aborted) {
      // A stop is not a failure: the pane goes back to what it showed before.
      if (!store.getState().lastPdf) clearPdf();
      setStatus("Build stopped.");
      return;
    }
    if (!store.getState().lastPdf) showPdfMessage("The build failed. See the error below.");
    showError({ firstError: `Unexpected error: ${errorMessage(error)}`, log: errorTrace(error) });
    setStatus("Build failed.", { tone: "bad" });
  } finally {
    buildController = null;
    setBuilding(false);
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
 * @param dropLastPage whether to exclude the shown PDF's last page
 */
async function exportPng(blob: Blob, stem: string, dropLastPage: boolean): Promise<void> {
  exporting = true;
  store.setState({ downloadDisabled: true });
  try {
    const pages = await renderPngPages(blob, {
      dropLastPage,
      onPage: (page, total) => setStatus(`Rendering page ${page} of ${total}…`, { spinning: true }),
    });
    let name: string;
    if (pages.length === 1) {
      name = pageImageName(stem, 1);
      saveBlob(new Blob([pages[0] as Uint8Array<ArrayBuffer>], { type: "image/png" }), name);
    } else {
      const { downloadZip } = await loadClientZip();
      const files = pages.map((bytes, index) => ({ name: pageImageName(stem, index + 1), input: bytes }));
      const zipBlob = await downloadZip(files).blob();
      name = pageArchiveName(stem);
      const typed = zipBlob.type === "application/zip" ? zipBlob : new Blob([zipBlob], { type: "application/zip" });
      saveBlob(typed, name);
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

/** Download > PDF: saves the shown PDF. */
export function downloadPdf(): void {
  // Named after the scenario the PDF shows: a published PDF is the
  // original's, not the renamed copy's.
  const { lastPdf, pdfPath, chosenPath } = store.getState();
  const path = pdfPath ?? chosenPath;
  if (!lastPdf || !path) return;
  saveBlob(lastPdf, `${basenameNoExt(path)}.pdf`);
}

/** Download > PNG: saves the shown PDF's pages as PNG. */
export function downloadPng(): void {
  const { lastPdf, pdfPath, chosenPath, pdfDropsLastPage } = store.getState();
  const path = pdfPath ?? chosenPath;
  if (exporting || !lastPdf || !path) return;
  exportPng(lastPdf, basenameNoExt(path), pdfDropsLastPage);
}
