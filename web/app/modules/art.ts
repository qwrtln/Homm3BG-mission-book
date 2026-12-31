// The art actions that write into the open scenario: inserting a picture and
// following an upload's new name.

import { flushSync } from "react-dom";
import { type ArtKind, artCommand, artPlace, renameArt } from "../../shared/art.ts";
import { singleEdit } from "../../shared/map-place.ts";
import { dialogClosed, openDialog } from "../store.ts";
import { requireEditor } from "./editor-api.ts";
import { offerUndo } from "./undo-toast.ts";
import { commitArtUpload } from "./upload-panel.ts";

/** Opens the book's art, over the uploads dialog. */
export function openArtLibrary(): void {
  openDialog("art");
}

/** Writes the command for one picture into the source, as one edit, and closes the dialogs to show it. */
export function insertArt(kind: ArtKind, name: string): void {
  // The dialogs give the focus back as they close, so they close first.
  flushSync(() => {
    dialogClosed("art");
    dialogClosed("upload");
  });
  const editor = requireEditor();
  const before = editor.getText();
  const { text, line } = artPlace(before, editor.getCursor().line, artCommand(kind, name), kind);
  const { from, to, insert } = singleEdit(before, text);
  editor.insertBlock(from, to, insert);
  editor.flashLine(line);
  offerUndo(editor, `Inserted at line ${line}.`);
}

/** Leaving an upload's name box: the source's commands take the new name too. */
export function commitArtName(uploadId: number): void {
  const renamed = commitArtUpload("dialog", uploadId);
  if (!renamed) return;
  const editor = requireEditor();
  const before = editor.getText();
  const after = renameArt(before, renamed.from, renamed.to);
  if (after === before) return;
  const { from, to, insert } = singleEdit(before, after);
  editor.replaceRange(from, to, insert);
}
