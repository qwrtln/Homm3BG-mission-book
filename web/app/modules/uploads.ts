import { sanitizeFilename } from "../../shared/dom-strings.ts";
import { headerPictureIn } from "../../shared/header-pictures.ts";
import { headerArgument } from "../../shared/typst-source.ts";
import { openDialog, store } from "../store.ts";
import { refreshUnsavedNote } from "./dirty.ts";
import { writeHeaderImage } from "./header-picture.ts";
import { saveUploads } from "./local-store.ts";
import { showToast } from "./toast.ts";
import { configureUploadPanel, resetUploadPanel, restoreUploadPanel, uploadHeaderPath } from "./upload-panel.ts";

// No server: a chosen file never leaves the browser, it just joins the
// virtual filesystem the build compiles from, under an editable target name.
// The cards, naming and drops are upload-panel.ts's and components/uploads/'s;
// the start wizard draws the same panel into its own panes.

// True between resetUploads() and the matching restoreUploads() of an open
// path. The panel's own reset/restore can each fire onChange while the
// staged map is in a transitional state (emptied, or only half restored);
// persisting then would store that transitional set over the one about to
// be offered, rather than a real user change.
let restoring = false;

// Where the header upload was staged at the last change.
let headerPath: string | null = null;

/** Clears every staged upload and its controls. */
export function resetUploads(): void {
  restoring = true;
  store.getState().uploadedFiles.clear();
  resetUploadPanel("dialog");
}

/**
 * Puts a resumed draft's committed assets back into the upload controls, so
 * "Save again" keeps carrying them.
 */
export function restoreUploads(files: { path: string; bytes: Uint8Array }[]): void {
  restoreUploadPanel("dialog", files);
  headerPath = uploadHeaderPath("dialog");
  restoring = false;
}

/**
 * Persists the staged map at once, as the uploads panel's own autosave.
 * Skipped while an open path is between resetUploads() and restoreUploads().
 */
function persistStagedUploads(): void {
  refreshUnsavedNote();
  const { chosenPath, uploadedFiles } = store.getState();
  if (restoring || !chosenPath) return;
  const assets = [...uploadedFiles].map(([path, bytes]) => ({ path, bytes }));
  void saveUploads(chosenPath, assets);
}

/**
 * Points the scenario at a header upload that was just added or renamed, when
 * the source names one of the book's own pictures or the upload's last name.
 * Any other image the contributor wrote stays.
 */
function followHeaderUpload(): void {
  const before = headerPath;
  headerPath = uploadHeaderPath("dialog");
  if (restoring || !headerPath || headerPath === before) return;
  const { editorText } = store.getState();
  const named = `assets/${headerArgument(editorText, "image")?.content}`;
  if (named === before || headerPictureIn(editorText)) writeHeaderImage(headerPath);
}

/** The header's "Maps & images" button: opens the uploads dialog. */
export function openUploadDialog(): void {
  openDialog("upload");
}

/** Tells the uploads dialog's panel how to name its files and what to do when they change. */
export function initUploads(): void {
  configureUploadPanel("dialog", {
    slug: () => sanitizeFilename(store.getState().chosenTitle),
    onChange() {
      followHeaderUpload();
      persistStagedUploads();
    },
    notify: showToast,
  });
}
