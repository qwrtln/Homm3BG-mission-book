// The book's maps a scenario names, and switching one of them to a map of the
// scenario's own. The book's files stay as they are: the new map is an upload,
// and the source's #map commands take its name.

import bookMaps from "virtual:book-maps";
import { flushSync } from "react-dom";
import { isLatexDraft } from "../../shared/build-plan.ts";
import { namedMaps, singleEdit, withMapName } from "../../shared/map-place.ts";
import { fileExtension, MAP_EXTENSION, MAPS_DIR } from "../../shared/upload-names.ts";
import { dialogClosed, type MapUpload, store } from "../store.ts";
import { requireEditor } from "./editor-api.ts";
import { showToast } from "./toast.ts";
import { offerUndo } from "./undo-toast.ts";
import { addMapCopy, readAsUint8Array, takeMapRenames } from "./upload-panel.ts";

/** One of the book's maps that the open scenario shows. */
export interface BookMap {
  name: string;
  /** its file in assets/map-files/, or null when none was saved */
  layout: string | null;
  /** has labels drawn on it */
  labelled: boolean;
}

/** The book's maps the source names, but for those an upload of the same name takes the place of. */
export function bookMapsIn(path: string | null, source: string, uploads: readonly MapUpload[]): BookMap[] {
  if (isLatexDraft(path)) return [];
  return namedMaps(source)
    .filter(({ name }) => Object.hasOwn(bookMaps, name) && !uploads.some((item) => item.path === `${MAPS_DIR}${name}`))
    .map(({ name, labelled }) => ({ name, labelled, layout: bookMaps[name] }));
}

/** Writes a new name into every #map of a file, as one edit; false when the source has none. */
function renameInSource(from: string, to: string): boolean {
  const editor = requireEditor();
  const before = editor.getText();
  const after = withMapName(before, from, to);
  if (after === before) return false;
  const edit = singleEdit(before, after);
  editor.replaceRange(edit.from, edit.to, edit.insert);
  return true;
}

/** Makes the source follow the uploads dialog's layouts to their new names. */
export function followMapNames(): void {
  for (const { from, to } of takeMapRenames("dialog")) renameInSource(from, to);
}

/** Stages a map in place of a book map, switches the source to it, and closes the dialog to show that. */
export function switchBookMap(bookName: string, png: Uint8Array, mapCode: string): void {
  const labelled = namedMaps(requireEditor().getText()).some((map) => map.name === bookName && map.labelled);
  const name = addMapCopy("dialog", png, mapCode, bookName);
  // The dialog gives the focus back as it closes, so it closes first.
  flushSync(() => dialogClosed("upload"));
  if (!renameInSource(bookName, name)) return;
  offerUndo(requireEditor(), `The map is now ${name}.${labelled ? " The labels drawn on it may need moving." : ""}`);
}

/** Takes the contributor's own picture in place of a book map. */
export async function replaceBookMap(bookName: string, file: File | undefined): Promise<void> {
  if (!file) return;
  if (fileExtension(file.name) !== MAP_EXTENSION) {
    showToast(`${file.name} is not a PNG. Nothing was changed.`, "bad");
    return;
  }
  switchBookMap(bookName, await readAsUint8Array(file), "");
}
