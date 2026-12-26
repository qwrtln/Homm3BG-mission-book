// The dialog that thanks a contributor for a new pull request
// (components/ScenarioSentDialog.tsx).

import { store } from "../store.ts";

/** How wide the picture of the first page is, in pixels: twice its size in the dialog. */
const PICTURE_WIDTH = 440;

/** A picture of the first page as the PDF pane shows it; null while it is not drawn. */
function firstPage(): string | null {
  const page = document.querySelector<HTMLCanvasElement>("#pdf-body canvas.pdf-page");
  if (!page?.width || !page.height) return null;
  const copy = document.createElement("canvas");
  copy.width = PICTURE_WIDTH;
  copy.height = Math.round((PICTURE_WIDTH * page.height) / page.width);
  const context = copy.getContext("2d");
  if (!context) return null;
  context.drawImage(page, 0, 0, copy.width, copy.height);
  // The pane draws a page only once it is in view. One that never was is see-through.
  const [, , , alpha] = context.getImageData(copy.width / 2, copy.height / 2, 1, 1).data;
  return alpha === 0 ? null : copy.toDataURL("image/png");
}

/** Thanks the contributor. Project members open pull requests all the time, and get no dialog. */
export function celebratePullRequest(prUrl: string): void {
  if (store.getState().isMember) return;
  store.setState({ scenarioSent: { prUrl, page: firstPage() } });
}

/** Closes the dialog. */
export function closeScenarioSent(): void {
  store.setState({ scenarioSent: null });
}
