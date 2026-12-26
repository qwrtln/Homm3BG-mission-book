// What a map dragged or resized on the PDF does to the source: one edit in
// the editor, which one undo takes back, and a build.

import {
  captionMovable,
  commandFor,
  movedTo,
  type PlacedMap,
  singleEdit,
  withBox,
  withCaption,
} from "../../shared/map-place.ts";
import type { PageRect } from "../../shared/page-diff.ts";
import { type MapMover, refreshMaps, setMapMover } from "../pdf/view.ts";
import { store } from "../store.ts";
import { compileText, runBuild } from "./build.ts";
import { getEditor } from "./editor-api.ts";
import { setStatus } from "./status.ts";

/** How far a map may land from where it was dropped, in PDF points: `at` is rounded to 0.1 mm. */
const TOLERANCE = 1;

/** Whether the compiler put a map of this name in the box on the page. */
function landed(maps: readonly PlacedMap[], name: string, page: number, box: PageRect): boolean {
  return maps.some(
    (map) =>
      map.name === name &&
      map.page === page &&
      Math.abs(map.left - box.left) < TOLERANCE &&
      Math.abs(map.top - box.top) < TOLERANCE,
  );
}

/** The 1-based line an offset is on. */
function lineAt(text: string, offset: number): number {
  return text.slice(0, offset).split("\n").length;
}

/** The text after a move, or why there is none. */
type Move = { text: string } | { problem: string };

const CHANGED: Move = { problem: "The map changed in the source since this PDF. Build it again to move the map." };

/** The text with the map in its new place on a page, when a place in the source puts it there. */
async function moved(
  text: string,
  maps: readonly PlacedMap[],
  index: number,
  page: number,
  box: PageRect,
): Promise<Move> {
  const command = commandFor(text, maps, index);
  if (!command) return CHANGED;
  const from = maps[index];
  if (page === from.page) return { text: withBox(text, command, box) };
  const later = page > from.page;
  const { sources, pageGone } = movedTo(text, command, box, later ? "later" : "earlier");
  const wanted = later && pageGone ? page - 1 : page;
  // Only the compiler knows which page a place in the source is on, so ask it.
  for (const candidate of sources) {
    const result = await compileText(candidate);
    if (result?.pdf && landed(result.maps, from.name, wanted, box)) return { text: candidate };
  }
  return { problem: `The map cannot go to page ${page}.` };
}

/** Writes a move of the map into the editor and builds it. */
async function apply(name: string, move: (text: string) => Move | Promise<Move>): Promise<void> {
  const editor = getEditor();
  const path = store.getState().chosenPath;
  if (!editor) return;
  const before = editor.getText();
  const result = await move(before);
  // Another scenario or an edit came while the compiler looked for the place.
  if (store.getState().chosenPath !== path || editor.getText() !== before) return refreshMaps();
  if ("problem" in result) {
    setStatus(result.problem, { tone: "bad" });
    return refreshMaps();
  }
  const after = result.text;
  if (after === before) return refreshMaps();
  const { from, to, insert } = singleEdit(before, after);
  editor.insertBlock(from, to, insert);
  const place = after.indexOf(`"${name}"`, Math.max(0, from - 200));
  editor.flashLine(lineAt(after, place < 0 ? from : place));
  await runBuild({ quiet: true });
  // New pages have put the handles back already. A failed build keeps the old pages, without them.
  refreshMaps();
}

function failed(error: unknown): void {
  console.error("The map could not be moved:", error);
  refreshMaps();
}

const mover: MapMover = {
  movable: (maps, index) => {
    const editor = getEditor();
    return editor !== null && commandFor(editor.getText(), maps, index) !== null;
  },
  drop: (maps, index, page, box) => {
    apply(maps[index].name, (text) => moved(text, maps, index, page, box)).catch(failed);
  },
  captionMovable: (maps, index, caption) => {
    const command = commandFor(getEditor()?.getText() ?? "", maps, index);
    return command !== null && captionMovable(command, maps[index], caption);
  },
  dropCaption: (maps, index, caption, box) => {
    const map = maps[index];
    apply(map.name, (text) => {
      const command = commandFor(text, maps, index);
      return command ? { text: withCaption(text, command, map, caption, box) } : CHANGED;
    }).catch(failed);
  },
  open: (maps, index) => {
    const editor = getEditor();
    const text = editor?.getText() ?? "";
    const command = commandFor(text, maps, index);
    if (!editor || !command) return;
    const line = lineAt(text, command.from);
    editor.revealLine(line);
    editor.flashLine(line);
  },
};

/** Lets the PDF pane move the maps of the open scenario. */
export function initMapMove(): void {
  setMapMover(mover);
}
