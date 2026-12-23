import type { PageRect } from "../../shared/page-diff.ts";
import { PNG_DPI } from "../../shared/page-images.ts";
import type { PageBox } from "../../shared/pdf-viewport.ts";
import { openDocument, type PdfDocument } from "./pdfjs.ts";

/** Space around and between pages, in px. Matches .pdf-pages in styles/app.css. */
export const PAGE_MARGIN = 12;

/** How far a change mark reaches past the box it marks, in px. */
const CHANGE_MARK_OUTSET = 2;

/**
 * The pixels are the same as with pdf.js's default, "display", which waits for
 * an animation frame between steps: a browser that gives few of them, as for a
 * covered window, would take seconds over a page.
 */
export const PANE_INTENT = "print";

/** A page's size in PDF points. */
export interface PageSize {
  width: number;
  height: number;
}

/** The top and height of every page in the pane's scrolled content. */
export function pageBoxes(pages: HTMLElement): PageBox[] {
  return [...pages.querySelectorAll<HTMLElement>(".pdf-page")].map((page) => ({
    top: page.offsetTop,
    height: page.offsetHeight,
  }));
}

/** One page laid out for the pane: its canvas has its size and is still blank. */
export interface Sheet {
  canvas: HTMLCanvasElement;
  /** the page's size in PDF points */
  size: PageSize;
  /** the canvas's size on screen, in px */
  width: number;
  height: number;
  draw(): Promise<void>;
}

/** Lays out a document's first `pageCount` pages, fitted to `fitWidth` at `zoom`. Draws none of them. */
export function layOutPages(doc: PdfDocument, pageCount: number, fitWidth: number, zoom: number): Promise<Sheet[]> {
  const pixelRatio = window.devicePixelRatio || 1;
  return Promise.all(
    Array.from({ length: pageCount }, async (_, index) => {
      const page = await doc.getPage(index + 1);
      const natural = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: (fitWidth / natural.width) * zoom });
      const width = Math.floor(viewport.width);
      const height = Math.floor(viewport.height);
      const canvas = document.createElement("canvas");
      canvas.className = "pdf-page";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", `Page ${index + 1}`);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const transform = pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0];
      return {
        canvas,
        size: { width: natural.width, height: natural.height },
        width,
        height,
        draw: () => {
          canvas.width = Math.floor(viewport.width * pixelRatio);
          canvas.height = Math.floor(viewport.height * pixelRatio);
          return page.render({ canvas, viewport, transform, intent: PANE_INTENT }).promise;
        },
      };
    }),
  );
}

/**
 * Marks places on the drawn pages for a moment. The marks share one layer,
 * which fades out and removes itself; a redraw or newer marks drop it if still showing.
 *
 * @param container the .pdf-pages element
 * @param sizes each drawn page's size in PDF points, in page order
 * @param changes rects in PDF points, by 1-based page
 */
export function markChanges(container: HTMLElement, sizes: PageSize[], changes: Map<number, PageRect[]>): void {
  const pages = container.querySelectorAll(".pdf-page");
  const layer = document.createElement("div");
  layer.className = "pdf-changes";
  for (const [number, rects] of changes) {
    const page = pages[number - 1];
    const size = sizes[number - 1];
    if (!(page instanceof HTMLElement) || !size) continue;
    // The pages are the positioned pane's children's children, and the layer
    // sits at the pane's origin: page offsets place the marks in it as they are.
    const ratio = page.offsetWidth / size.width;
    for (const rect of rects) {
      const mark = document.createElement("div");
      mark.className = "pdf-change";
      mark.style.left = `${page.offsetLeft + rect.left * ratio - CHANGE_MARK_OUTSET}px`;
      mark.style.top = `${page.offsetTop + rect.top * ratio - CHANGE_MARK_OUTSET}px`;
      mark.style.width = `${rect.width * ratio + 2 * CHANGE_MARK_OUTSET}px`;
      mark.style.height = `${rect.height * ratio + 2 * CHANGE_MARK_OUTSET}px`;
      layer.append(mark);
    }
  }
  if (!layer.childElementCount) return;
  container.querySelector(".pdf-changes")?.remove();
  layer.addEventListener("animationend", () => layer.remove(), { once: true });
  container.append(layer);
}

/** Encodes a canvas as PNG bytes. */
function canvasToPng(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("The page could not be encoded as a PNG."));
        return;
      }
      blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject);
    }, "image/png");
  });
}

/**
 * Renders a PDF's pages to PNG bytes at PNG_DPI, through a loading task of
 * its own: it never touches the pane's shown document, its tickets, or its
 * zoom. Used by the PNG export, independently of what the pane currently
 * draws.
 *
 * @param blob PDF bytes, tagged application/pdf
 * @param options onPage reports progress before each page renders, 1-based,
 *   against the total.
 * @returns one PNG per page, in page order
 */
export async function renderPngPages(
  blob: Blob,
  { onPage }: { onPage?: (page: number, total: number) => void } = {},
): Promise<Uint8Array[]> {
  const { task, ready } = await openDocument(blob, { ownWorker: true });
  try {
    const doc = await ready;
    const total = doc.numPages;
    const scale = PNG_DPI / 72;
    const pages: Uint8Array[] = [];
    for (let number = 1; number <= total; number += 1) {
      onPage?.(number, total);
      const page = await doc.getPage(number);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvas, viewport }).promise;
      pages.push(await canvasToPng(canvas));
      // Frees the backing store now rather than at the next collection: at
      // PNG_DPI an A6 page alone is several megabytes.
      canvas.width = 0;
      canvas.height = 0;
    }
    return pages;
  } finally {
    task.destroy();
  }
}
