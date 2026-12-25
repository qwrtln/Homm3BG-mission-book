// The header image as the open scenario's source names it: what the picker
// writes there, and what an upload that takes a picked picture's place does.

import { headerArgument } from "../../shared/typst-source.ts";
import { openDialog, store, type UploadPanelId } from "../store.ts";
import { requireEditor } from "./editor-api.ts";
import { removeHeader } from "./upload-panel.ts";
import { pickWizardPicture } from "./wizard.ts";

/** Opens the picker for the start wizard, or for the open scenario. */
export function openHeaderPictures(target: UploadPanelId): void {
  store.setState({ headerPictureTarget: target });
  openDialog("headerpicture");
}

/** Makes a repository path the header image of the open scenario, as an edit the contributor can undo. */
export function writeHeaderImage(path: string): void {
  const editor = requireEditor();
  const image = headerArgument(editor.getText(), "image");
  if (image) editor.replaceRange(image.from, image.to, path.slice("assets/".length));
}

/** Takes one of the book's own pictures as the header image, in place of an uploaded one. */
export function pickHeaderPicture(path: string): void {
  const { headerPictureTarget, uploadPanels } = store.getState();
  if (uploadPanels[headerPictureTarget].header) removeHeader(headerPictureTarget);
  if (headerPictureTarget === "wizard") pickWizardPicture(path);
  else writeHeaderImage(path);
}
