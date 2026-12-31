// The PDF pane's logic: which document it shows, how its pages are drawn and
// redrawn, and the zoom. components/workspace/PdfView.tsx renders the pane
// and hands its elements over through attachPdfPane(); what the pane says
// (a message, the loading spinner, the pages) and the zoom live in the store.

import { flushSync } from "react-dom";
import { isLatexDraft } from "../../shared/build-plan.ts";
import { mapLine } from "../../shared/line-diff.ts";
import type { PlacedMap } from "../../shared/map-place.ts";
import { changedRects, type PageRect } from "../../shared/page-diff.ts";
import { sourceLine, type TextRun } from "../../shared/page-match.ts";
import { cardForMap, headerLines, mapAt, onHeaderPicture, type Point } from "../../shared/pdf-targets.ts";
import {
  anchorScrollTop,
  centrePages,
  drawOrder,
  easeInOutCubic,
  type PdfAnchor,
  revealScroll,
  type ScrollPosition,
  scrollAnchor,
  stackPages,
  ZOOM_STEPS,
  zoomStep,
} from "../../shared/pdf-viewport.ts";
import { bookMapsIn } from "../modules/book-map.ts";
import { buildKeyLabel, LATEX_DRAFT_NOTICE } from "../modules/dom.ts";
import { getEditor, requireEditor } from "../modules/editor-api.ts";
import {
  type BuildErrorState,
  openImagesAt,
  type PdfPaneContent,
  previewShown,
  store,
  type WorkspaceState,
} from "../store.ts";
import { attachMapDrag, type MapDrag } from "./map-drag.ts";
import { pageText } from "./page-text.ts";
import { layOutPages, markChanges, PAGE_MARGIN, type PageSize, pageBoxes, type Sheet } from "./pages.ts";
import { dropPaneWorker, openDocument, type PdfDocument, type PdfLoadingTask } from "./pdfjs.ts";

export { renderPngPages } from "./pages.ts";

/** How long a pane resize must settle before the pages redraw, in ms. */
const RESIZE_SETTLE_MS = 150;
/** How long the scroll to a change takes. */
const SCROLL_MS = 300;

/** The pane's two elements: the scrolling body, and the host the drawn pages go into. */
interface PaneElements {
  body: HTMLElement;
  pages: HTMLElement;
}

let pane: PaneElements | null = null;

/**
 * The document the pane shows, or is about to show, with the task that
 * loaded it: destroying the task is what frees the document, and the number
 * of its pages the pane draws. The text of each page a double-click has read
 * goes with it.
 */
interface ShownDocument {
  task: PdfLoadingTask;
  doc: PdfDocument;
  pageCount: number;
  /** The source and scenario the document was built from, for the double-click. */
  source: string;
  path: string | null;
  text: Map<number, Promise<TextRun[]>>;
  /** where the compiler put the pinned maps */
  maps: readonly PlacedMap[];
}

/** Null for a placeholder. */
let shown: ShownDocument | null = null;

/** The pane width the shown pages were fitted to; 0 when drawn while hidden. */
let drawnWidth = 0;

/** The zoom the shown pages were drawn at. */
let drawnZoom = 1;

/** Each drawn page's size in PDF points, in page order. */
let drawnSizes: PageSize[] = [];

// Tickets let the newest request win. A document load that finishes after a
// newer showPdf or clearPdf is dropped; a render that finishes after a newer
// render (a zoom, a resize, the next build) is dropped before it swaps in.
let loadTicket = 0;
let renderTicket = 0;

let errorSeq = 0;

/** What moves a map in the source once the reader dragged it on a page. */
export interface MapMover {
  movable(maps: readonly PlacedMap[], index: number): boolean;
  drop(maps: readonly PlacedMap[], index: number, page: number, box: PageRect): void;
  captionMovable(maps: readonly PlacedMap[], index: number, caption: number): boolean;
  dropCaption(maps: readonly PlacedMap[], index: number, caption: number, box: PageRect): void;
  open(maps: readonly PlacedMap[], index: number): void;
}

// Set by modules/map-move.ts, which imports the build and so this module.
let mover: MapMover | null = null;
let mapDrag: MapDrag | null = null;

/** Says what moves the maps. */
export function setMapMover(value: MapMover): void {
  mover = value;
}

/** Puts the maps' handles back over the pages as they are. */
export function refreshMaps(): void {
  mapDrag?.refresh();
}

/** Whether the pages show the scenario open in the editor. */
function showsOpenScenario(): boolean {
  const state = store.getState();
  return shown !== null && shown.path !== null && shown.path === state.chosenPath && !previewShown(state);
}

function requirePane(): PaneElements {
  if (pane === null) throw new Error("The PDF pane is not mounted yet.");
  return pane;
}

/** Writes the store and renders it at once: the pane measures its pages right after. */
function commit(partial: Partial<WorkspaceState>): void {
  flushSync(() => store.setState(partial));
}

/** The width a page fills at zoom 1 in a pane this wide. 1px spare: clientWidth rounds a
 * fractional pane width, up as well as down, and pages half a pixel too wide get a sideways scroll bar. */
function fitWidthFor(paneWidth: number): number {
  return Math.max(paneWidth - 2 * PAGE_MARGIN - 1, 100);
}

/**
 * Scales the drawn pages to a new pane width, keeping the reader's place. The
 * browser stretches the pixels it has, in the same frame as the resize, so no
 * frame shows pages at the old size. A redraw sharpens them afterwards.
 */
function stretchPages(paneWidth: number): void {
  const { body, pages } = requirePane();
  const canvases = pages.querySelectorAll<HTMLCanvasElement>(".pdf-page");
  if (!canvases.length) return;
  const { anchor, across } = readerPlace();
  // The marks are placed in px of the old size.
  pages.querySelector(".pdf-changes")?.remove();
  canvases.forEach((canvas, index) => {
    const size = drawnSizes[index];
    if (!size) return;
    const scale = (fitWidthFor(paneWidth) / size.width) * drawnZoom;
    canvas.style.width = `${Math.floor(size.width * scale)}px`;
    canvas.style.height = `${Math.floor(size.height * scale)}px`;
  });
  body.scrollTop = anchorScrollTop(pageBoxes(pages), anchor);
  body.scrollLeft = across * body.scrollWidth - body.clientWidth / 2;
  refreshMaps();
}

/** What the PDF pane says with nothing built yet. */
export function emptyMessage(path: string | null): string {
  if (isLatexDraft(path)) return LATEX_DRAFT_NOTICE;
  return `No PDF yet. Press Build PDF or ${buildKeyLabel()}.`;
}

/**
 * Hands the pane's elements over when its component mounts, and wires what
 * needs them: the reader's place, kept while the pane is hidden, and a redraw
 * when the pane's width changes. The returned function undoes it.
 */
export function attachPdfPane(body: HTMLElement, pages: HTMLElement): () => void {
  pane = { body, pages };

  // Hiding the pane (the welcome screen over a scenario left open) takes its
  // width to 0 and its scroll to the top. Neither is the reader's doing: the
  // pages stay as drawn, and the place comes back with the pane.
  let place = { top: 0, left: 0 };
  let hidden = false;
  const onScroll = () => {
    if (body.clientWidth > 0) place = { top: body.scrollTop, left: body.scrollLeft };
  };
  body.addEventListener("scroll", onScroll);
  let settle: number | undefined;
  let seenWidth = 0;
  const observer = new ResizeObserver(() => {
    const width = body.clientWidth;
    if (width === 0) {
      hidden = true;
      seenWidth = 0; // pages drawn while hidden need a redraw, even at the same width
      clearTimeout(settle);
      return;
    }
    if (hidden) {
      hidden = false;
      body.scrollTop = place.top;
      body.scrollLeft = place.left;
    }
    if (width === seenWidth) return; // a height change leaves the fit alone
    seenWidth = width;
    clearTimeout(settle);
    stretchPages(width);
    if (width === drawnWidth) return; // back to the width they were drawn for
    // Pages drawn while hidden are at the smallest size: replace them at once.
    settle = window.setTimeout(redraw, drawnWidth === 0 ? 0 : RESIZE_SETTLE_MS);
  });
  observer.observe(body);
  pages.addEventListener("dblclick", jumpFromPage);
  pages.addEventListener("pointermove", hintAtHeader);
  mapDrag = attachMapDrag({
    body,
    container: () => pages.querySelector<HTMLElement>(".pdf-pages"),
    sizes: () => drawnSizes,
    maps: () => shown?.maps ?? [],
    movable: (index) => showsOpenScenario() && shown !== null && (mover?.movable(shown.maps, index) ?? false),
    captionMovable: (index, caption) => shown !== null && (mover?.captionMovable(shown.maps, index, caption) ?? false),
    onCaptionDrop: (index, caption, box) => shown && mover?.dropCaption(shown.maps, index, caption, box),
    runs: (page) => (shown ? readText(shown, page) : Promise.resolve([])),
    onDrop: (index, page, box) => shown && mover?.drop(shown.maps, index, page, box),
    onOpen: (index) => {
      if (!shown || !showsOpenScenario() || openMapCard(shown.maps[index].name)) return;
      mover?.open(shown.maps, index);
    },
  });

  return () => {
    observer.disconnect();
    body.removeEventListener("scroll", onScroll);
    pages.removeEventListener("dblclick", jumpFromPage);
    pages.removeEventListener("pointermove", hintAtHeader);
    mapDrag?.detach();
    mapDrag = null;
    clearTimeout(settle);
    pane = null;
  };
}

/** Opens the dialog on the card of a map, uploaded or the book's; false when it has none. */
function openMapCard(name: string): boolean {
  const { uploadPanels, chosenPath, editorText } = store.getState();
  const { maps } = uploadPanels.dialog;
  const id = cardForMap(maps, name);
  if (id !== null) openImagesAt({ kind: "map", id });
  else if (bookMapsIn(chosenPath, editorText, maps).some((map) => map.name === name)) {
    openImagesAt({ kind: "book-map", name });
  } else return false;
  return true;
}

/** The page a mouse event is on, 0-based, and the spot on it in PDF points; null off the pages. */
function spotAt(event: MouseEvent): { canvas: HTMLElement; index: number; point: Point } | null {
  const canvas = event.target;
  if (!(canvas instanceof HTMLElement) || !canvas.classList.contains("pdf-page")) return null;
  const index = [...requirePane().pages.querySelectorAll(".pdf-page")].indexOf(canvas);
  const size = drawnSizes[index];
  if (!size) return null;
  const rect = canvas.getBoundingClientRect();
  const point = {
    x: ((event.clientX - rect.left) * size.width) / rect.width,
    y: ((event.clientY - rect.top) * size.height) / rect.height,
  };
  return { canvas, index, point };
}

/** Whether a spot of the shown document is on its header picture. */
function onHeader(document: ShownDocument, index: number, point: Point): boolean {
  const lines = index === 0 ? headerLines(document.source) : null;
  return lines !== null && onHeaderPicture(point, lines);
}

/** Shows that the header picture can be double-clicked. */
function hintAtHeader(event: MouseEvent): void {
  const spot = spotAt(event);
  if (!spot) return;
  const hint = shown !== null && showsOpenScenario() && onHeader(shown, spot.index, spot.point);
  spot.canvas.style.cursor = hint ? "pointer" : "";
  spot.canvas.title = hint ? "Double-click to change the header image" : "";
}

/**
 * A double-click on the header picture, or on a map that has a card, opens the
 * Maps & images dialog on it. Anywhere else it moves the editor to the source
 * line that holds the words under the pointer and flashes it. Silent when the
 * shown PDF is not the open scenario's, or the words are in no line.
 */
async function jumpFromPage(event: MouseEvent): Promise<void> {
  const current = shown;
  const spot = spotAt(event);
  if (!current || !spot) return;
  // The document's own source and path, not the store's: a newer build sets
  // those before its document replaces this one.
  const { source, path } = current;
  // A preview has no source to go to, even beside a scenario of the same path.
  if (!showsOpenScenario() || !getEditor()) return;
  const { index, point } = spot;
  if (onHeader(current, index, point)) {
    openImagesAt({ kind: "header" });
    return;
  }
  // A map that cannot be dragged has no handle over it, so the page takes the click.
  const map = mapAt(current.maps, index + 1, point);
  if (map !== null && openMapCard(current.maps[map].name)) return;

  let built: number | null;
  try {
    built = sourceLine(source, await readText(current, index + 1), point);
  } catch (error) {
    console.warn("The page's text could not be read:", error);
    return;
  }
  // Another document or scenario may have come while reading.
  const editor = getEditor();
  if (built === null || shown !== current || path !== store.getState().chosenPath || !editor) return;
  const line = mapLine(source, editor.getText(), built);
  editor.revealLine(line);
  editor.flashLine(line);

  // Stacked panes: the editor may be off screen. Side by side, it never is.
  const editorPane = document.querySelector("#editor-pane");
  if (!editorPane) return;
  const box = editorPane.getBoundingClientRect();
  const visible = box.top >= 0 && box.left >= 0 && box.bottom <= window.innerHeight && box.right <= window.innerWidth;
  if (!visible) editorPane.scrollIntoView({ block: "nearest" });
}

/** One page's text, read once per document. A failed read is tried again by the next call. */
function readText(document: ShownDocument, number: number): Promise<TextRun[]> {
  let text = document.text.get(number);
  if (!text) {
    text = pageText(document.doc, number);
    document.text.set(number, text);
    text.catch(() => document.text.delete(number));
  }
  return text;
}

/** Drops the shown document and whatever render or load is in flight. */
function forgetDocument(): void {
  loadTicket += 1;
  renderTicket += 1;
  shown?.task.destroy();
  shown = null;
  pane?.pages.replaceChildren();
}

/** Replaces the pages with a centred message or the loading spinner. */
function showPlaceholder(content: PdfPaneContent): void {
  forgetDocument();
  store.setState({ pdfPane: content });
}

export function showPdfMessage(text: string): void {
  showPlaceholder({ kind: "message", text });
}

/** @param text what the pane says while it waits */
export function showPdfLoading(text: string): void {
  showPlaceholder({ kind: "loading", text });
}

/** Empties the PDF pane and the error panel. */
export function clearPdf(): void {
  store.setState({
    lastPdf: null,
    pdfSource: null,
    pdfUploads: null,
    pdfPath: null,
    downloadDisabled: true,
    buildError: null,
  });
  showPlaceholder({ kind: "empty" });
  clearErrorLine();
}

/**
 * What the shown PDF was built from, as submitBlockers takes it: the text
 * and the uploads of its build. Null when no PDF is shown.
 */
export function builtFingerprint(): { text: string; uploads: string } | null {
  // An empty text or an empty uploads signature (no uploads) is still set.
  const { lastPdf, pdfSource, pdfUploads } = store.getState();
  if (!lastPdf || pdfSource === null || pdfUploads === null) return null;
  return { text: pdfSource, uploads: pdfUploads };
}

/** Removes the failed build's line mark and its diagnostic, if any. */
export function clearErrorLine(): void {
  getEditor()?.markError(null);
}

/** Puts the editor's cursor on a line and scrolls it into view, counted from 1. */
export function jumpToLine(line: number): void {
  requireEditor().revealLine(line);
}

/**
 * Shows a PDF in the pane. Each page it replaces stays on screen until the
 * new one is drawn, and the new ones open where the reader was: the same
 * page, the same spot on it, the same zoom. When something changed and none of
 * it is in view, they scroll to the nearest change and mark it on arrival.
 *
 * Resolves once the pages in view are drawn; the others follow. Never rejects: a PDF that cannot be
 * drawn leaves a message in the pane, and Download still offers its bytes.
 *
 * @param blob PDF bytes, tagged application/pdf
 * @param source the editor source the PDF stands for; an edit away from it
 *   makes the PDF stale
 * @param options path is the scenario the PDF shows, which names the download;
 *   it defaults to the one in the editor. uploads is the uploadsSignature the
 *   build compiled with. maps is where the pinned maps stand. before is the last build's text: what changed since is
 *   marked briefly, from the moment the pages show. onText takes this
 *   document's text, which is the next build's before
 */
export async function showPdf(
  blob: Blob,
  source: string,
  {
    path = store.getState().chosenPath,
    uploads,
    maps = [],
    before,
    onText,
  }: {
    path?: string | null;
    uploads: string;
    maps?: readonly PlacedMap[];
    before?: TextRun[][];
    onText?: (text: TextRun[][]) => void;
  },
): Promise<void> {
  store.setState({
    lastPdf: blob,
    pdfSource: source,
    pdfUploads: uploads,
    pdfPath: path,
    downloadDisabled: false,
  });
  loadTicket += 1;
  const ticket = loadTicket;
  let task: PdfLoadingTask | null = null;
  try {
    const opened = await openDocument(blob);
    task = opened.task;
    const doc = await opened.ready;
    if (ticket !== loadTicket) {
      task.destroy();
      return;
    }
    // The old pages are already drawn, so the old document can go now.
    shown?.task.destroy();
    shown = { task, doc, pageCount: doc.numPages, source, path, text: new Map(), maps };
    const current = shown;
    const text = documentText(current).then((read) => {
      onText?.(read);
      return read;
    });
    // The marks are a courtesy: without the text there are none.
    text.catch((error) => {
      if (shown === current) console.warn("The pages' text could not be read:", error);
    });
    const changes = before && text.then((read) => findChanges(current, before, read)).catch(() => null);
    const { rest, onScreen, scrolled } = await renderPages(changes);
    rest.catch((error) => showDrawFailure(ticket, error));
    const found = await changes;
    if (!onScreen || !found || shown !== current) return;
    scrolled.then(() => {
      if (shown !== current) return;
      markChanges(requirePane().pages, drawnSizes, found.marks);
      // Changed glyphs follow, as soon as their places are read.
      found.placed?.then(
        (marks) => shown === current && markChanges(requirePane().pages, drawnSizes, marks),
        () => {},
      );
    });
  } catch (error) {
    // A task that never became the shown document has nothing else to free it.
    if (task && shown?.task !== task) task.destroy();
    showDrawFailure(ticket, error);
  }
}

/** Says that a document cannot be drawn, unless a newer one has come. */
function showDrawFailure(ticket: number, error: unknown): void {
  if (ticket !== loadTicket) return;
  console.warn("The PDF could not be drawn:", error);
  showPdfMessage("This PDF cannot be shown here. Download it to read it.");
  // The fault may be the worker's, and nothing shown needs it now.
  dropPaneWorker();
}

/** Every page's text, with the glyphs unplaced: quick enough to read while the first pages are drawn. */
function documentText({ doc, pageCount }: ShownDocument): Promise<TextRun[][]> {
  return Promise.all(Array.from({ length: pageCount }, (_, index) => pageText(doc, index + 1, { places: false })));
}

/** What changed on the pages since the last build, as boxes in PDF points by 1-based page. */
interface Changes {
  marks: Map<number, PageRect[]>;
  /** The same with the changed glyphs, when those take longer to find. */
  placed?: Promise<Map<number, PageRect[]>>;
}

/** Finds the changes: the words at once. Glyphs come later, unless nothing else changed and theirs are the only marks. */
async function findChanges(document: ShownDocument, before: TextRun[][], text: TextRun[][]): Promise<Changes> {
  const { marks, unplaced } = changedRects(before, text);
  if (!unplaced.size) return { marks };
  const placed = Promise.all(
    text.map((runs, index) => (unplaced.has(index + 1) ? readText(document, index + 1) : runs)),
  ).then((runs) => changedRects(before, runs).marks);
  if (!marks.size) return { marks: await placed };
  placed.catch(() => {}); // the words are marked all the same
  return { marks, placed };
}

/** The reader's place on the pages in the pane, and the pane's middle as a share of the pages' width. */
function readerPlace(): { anchor: PdfAnchor; across: number } {
  const { body, pages } = requirePane();
  return {
    anchor: scrollAnchor(pageBoxes(pages), body.scrollTop),
    across: body.scrollWidth > 0 ? (body.scrollLeft + body.clientWidth / 2) / body.scrollWidth : 0.5,
  };
}

/**
 * Scrolls the pane to `to`, easing in and out. Stops where it is when the
 * reader takes over or a newer render starts; jumps for reduced motion.
 */
function scrollEased(body: HTMLElement, to: ScrollPosition, ticket: number): Promise<void> {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    body.scrollTop = to.top;
    body.scrollLeft = to.left;
    return Promise.resolve();
  }
  const from = { left: body.scrollLeft, top: body.scrollTop };
  const by = {
    left: Math.min(to.left, body.scrollWidth - body.clientWidth) - from.left,
    top: Math.min(to.top, body.scrollHeight - body.clientHeight) - from.top,
  };
  const taken = new AbortController();
  for (const type of ["wheel", "pointerdown", "touchstart", "keydown"]) {
    body.addEventListener(type, () => taken.abort(), { signal: taken.signal, passive: true });
  }
  return new Promise((resolve) => {
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min((now - start) / SCROLL_MS, 1);
      if (!taken.signal.aborted && ticket === renderTicket) {
        const share = easeInOutCubic(t);
        body.scrollTop = from.top + by.top * share;
        // Left alone when there is no way to go: the reader's place keeps its fraction of a pixel.
        if (by.left !== 0) body.scrollLeft = from.left + by.left * share;
        if (t < 1) {
          requestAnimationFrame(step);
          return;
        }
      }
      taken.abort();
      resolve();
    };
    requestAnimationFrame(step);
  });
}

/**
 * Draws the shown document's pages at the current zoom into fresh canvases:
 * first the pages in view, which then go on screen at the reader's place, then
 * the others one by one. With changes to show and none in view, the reader's
 * place scrolls to the nearest one. Until its turn a page shows what it showed before,
 * or a blank sheet. Dropped unfinished when a newer render starts.
 *
 * @param changes holds the pages back until it settles: the marks show together with them
 * @returns once the pages in view are on screen, or onScreen false when dropped; scrolled settles when the
 *   reader's place is the last, and rest after the last page
 */
async function renderPages(
  changes?: Promise<Changes | null>,
): Promise<{ onScreen: boolean; scrolled: Promise<void>; rest: Promise<void> }> {
  const dropped = { onScreen: false, scrolled: Promise.resolve(), rest: Promise.resolve() };
  if (!shown) return dropped;
  const { doc, pageCount } = shown;
  const { body, pages: host } = requirePane();
  renderTicket += 1;
  const ticket = renderTicket;
  // A hidden pane has no width yet; the resize observer redraws once it has one.
  const paneWidth = body.clientWidth;
  const fitWidth = fitWidthFor(paneWidth);
  const zoom = store.getState().pdfZoom;

  /** Whether the page was drawn and this is still the newest render. */
  const draw = async (sheet: Sheet): Promise<boolean> => {
    if (ticket !== renderTicket) return false;
    try {
      await sheet.draw();
    } catch (error) {
      if (ticket === renderTicket) throw error; // else the document went while drawing
    }
    return ticket === renderTicket;
  };

  let sheets: Sheet[];
  try {
    sheets = await layOutPages(doc, pageCount, fitWidth, zoom);
  } catch (error) {
    if (ticket !== renderTicket) return dropped;
    throw error;
  }
  if (ticket !== renderTicket) return dropped;

  const boxes = stackPages(
    sheets.map((sheet) => sheet.height),
    PAGE_MARGIN,
  );
  const drawn = new Set<number>();
  /** Draws the pages in view at a scroll position that are not drawn yet. */
  const drawView = async (scrollTop: number): Promise<boolean> => {
    const { order, inView } = drawOrder(boxes, scrollTop, body.clientHeight);
    for (const index of order.slice(0, inView)) {
      if (drawn.has(index)) continue;
      if (!(await draw(sheets[index]))) return false;
      drawn.add(index);
    }
    return true;
  };
  const readerTop = () => anchorScrollTop(boxes, readerPlace().anchor);
  if (!(await drawView(readerTop()))) return dropped;

  const marks = (await changes)?.marks;
  if (ticket !== renderTicket) return dropped;
  const across = centrePages(
    sheets.map((sheet) => sheet.width),
    PAGE_MARGIN,
    paneWidth,
  );
  const places = [...(marks ?? [])].flatMap(([number, rects]) => {
    const { top, height } = boxes[number - 1];
    const ratio = height / sheets[number - 1].size.height;
    const left = across.lefts[number - 1];
    return rects.map((rect) => ({
      left: left + rect.left * ratio,
      top: top + rect.top * ratio,
      width: rect.width * ratio,
      height: rect.height * ratio,
    }));
  });
  /** The reader's sideways scroll on the new pages: the pane's middle stays put. */
  const readerLeft = () => {
    const left = readerPlace().across * across.width - paneWidth / 2;
    return Math.min(Math.max(left, 0), across.width - paneWidth);
  };
  /** Where to scroll for the changes; null keeps the reader's place. */
  const reveal = () =>
    paneWidth > 0
      ? revealScroll(places, { left: readerLeft(), top: readerTop(), width: paneWidth, height: body.clientHeight })
      : null;
  const target = reveal();
  if (target !== null && !(await drawView(target.top))) return dropped;

  // Read the place only now: the reader may have scrolled while this drew.
  const place = readerPlace();
  const moveTo = reveal();
  const old = [...host.querySelectorAll<HTMLCanvasElement>(".pdf-page")];
  const { order } = drawOrder(boxes, moveTo?.top ?? readerTop(), body.clientHeight);
  const later = order.filter((index) => !drawn.has(index));
  const container = document.createElement("div");
  container.className = "pdf-pages";
  const standIns = new Map<number, HTMLCanvasElement>();
  for (const index of later) {
    const standIn = old[index];
    if (!standIn) continue;
    standIn.style.width = `${sheets[index].width}px`;
    standIn.style.height = `${sheets[index].height}px`;
    standIns.set(index, standIn);
  }
  container.append(...sheets.map((sheet, index) => standIns.get(index) ?? sheet.canvas));
  // The placeholder leaves the pane before the pages are measured.
  commit({ pdfPane: { kind: "pages" }, pdfPageCount: pageCount });
  host.replaceChildren(container);
  drawnWidth = paneWidth;
  drawnZoom = zoom;
  drawnSizes = sheets.map((sheet) => sheet.size);
  body.scrollTop = anchorScrollTop(pageBoxes(container), place.anchor);
  body.scrollLeft = place.across * body.scrollWidth - body.clientWidth / 2;

  refreshMaps();

  const scrolled = moveTo === null ? Promise.resolve() : scrollEased(body, moveTo, ticket);

  const drawRest = async () => {
    await scrolled; // drawing would make the scroll stutter
    for (const index of later) {
      if (!(await draw(sheets[index]))) return;
      standIns.get(index)?.replaceWith(sheets[index].canvas);
    }
  };
  return { onScreen: true, scrolled, rest: drawRest() };
}

/** Redraws the shown pages, if any, keeping the reader's place. */
function redraw(): void {
  if (!shown) return;
  const ticket = loadTicket;
  renderPages()
    .then(({ rest }) => rest)
    .catch((error) => {
      if (ticket !== loadTicket) return;
      console.warn("The PDF could not be redrawn:", error);
    });
}

/** @param value share of the fit-to-width size */
export function setZoom(value: number): void {
  store.setState({ pdfZoom: value });
  redraw();
}

/** One step in or out from the current zoom. */
export function stepZoom(direction: 1 | -1): void {
  setZoom(zoomStep(store.getState().pdfZoom, direction));
}

/** Whether the zoom can go no further out, and no further in. */
export function zoomLimits(zoom: number): { min: boolean; max: boolean } {
  return { min: zoom <= ZOOM_STEPS[0], max: zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1] };
}

/**
 * Shows the build's first error. With an errorSpot it is a button that
 * jumps the editor there, and that line stays marked, its token underlined
 * with the message, until the next build.
 *
 * @param source the text the build compiled; the editor is marked only while it still holds that text
 */
export function showError(record: Pick<BuildRecord, "firstError" | "errorSpot" | "log">, source?: string): void {
  clearErrorLine();
  const firstError = record.firstError || "The build failed, but the compiler named no error.";
  const error: BuildErrorState = {
    id: (errorSeq += 1),
    firstError,
    errorSpot: record.errorSpot ?? null,
    log: record.log || "",
  };
  store.setState({ buildError: error });
  // The mark stays until the next build, and follows its line through edits.
  // An edit during the build moved the text under the spot: no mark then.
  if (error.errorSpot === null) return;
  const editor = requireEditor();
  if (source === undefined || editor.getText() === source)
    editor.markError({ ...error.errorSpot, message: firstError });
}
