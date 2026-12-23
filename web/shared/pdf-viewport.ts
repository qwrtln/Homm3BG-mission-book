/**
 * Zoom levels the PDF pane steps through, as a share of the width that fits
 * the pane. 1 is "fit to width", where a new pane starts.
 */
export const ZOOM_STEPS = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 3];

/**
 * The next zoom level up or down from `current`. A level between two steps
 * moves to the nearer step in that direction; the ends stay where they are.
 *
 * @param direction 1 zooms in, -1 zooms out
 */
export function zoomStep(current: number, direction: 1 | -1): number {
  if (direction > 0) return ZOOM_STEPS.find((step) => step > current + 1e-9) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
  return [...ZOOM_STEPS].reverse().find((step) => step < current - 1e-9) ?? ZOOM_STEPS[0];
}

/**
 * Where the reader is in the document, independent of zoom and of page size:
 * the page at the top edge of the view and how far down it the edge sits.
 */
export interface PdfAnchor {
  /** zero-based index of the page at the top edge */
  page: number;
  /** how far down that page the top edge is, 0 to 1 */
  offset: number;
}

export interface PageBox {
  /** the page's top in the scrolled content, in px */
  top: number;
  height: number;
}

/**
 * Stacks pages of these heights as the pane does, with `margin` before,
 * between and after them.
 */
export function stackPages(heights: readonly number[], margin: number): PageBox[] {
  let top = margin;
  return heights.map((height) => {
    const box = { top, height };
    top += height + margin;
    return box;
  });
}

/**
 * The order to draw pages in: first those in a view of `viewHeight` at
 * `scrollTop`, then the ones after them, then the ones before.
 *
 * @param pages in document order
 * @returns zero-based page indexes, and how many of the first ones are in view, at least one
 */
export function drawOrder(
  pages: readonly PageBox[],
  scrollTop: number,
  viewHeight: number,
): { order: number[]; inView: number } {
  const indexes = pages.map((_, index) => index);
  const isBefore = (index: number) => pages[index].top + pages[index].height <= scrollTop;
  // A view past the last page still shows that page's end.
  const first = Math.min(indexes.filter(isBefore).length, Math.max(pages.length - 1, 0));
  const inView = indexes.filter((index) => index >= first && pages[index].top < scrollTop + viewHeight).length;
  return { order: [...indexes.slice(first), ...indexes.slice(0, first)], inView: Math.max(inView, 1) };
}

/**
 * Where to scroll so that one of these places shows: the one nearest to the
 * view, a third of the way down it.
 *
 * @param places in the same px as the scroll position
 * @returns null when there is nothing to scroll for: no place, or one that shows already
 */
export function revealScrollTop(places: readonly PageBox[], scrollTop: number, viewHeight: number): number | null {
  const bottom = scrollTop + viewHeight;
  let nearest: { top: number; distance: number } | null = null;
  for (const { top, height } of places) {
    const distance = Math.max(scrollTop - top, top + height - bottom);
    if (distance <= 0) return null;
    if (!nearest || distance < nearest.distance) nearest = { top, distance };
  }
  return nearest && Math.max(nearest.top - viewHeight / 3, 0);
}

/** Slow, fast, slow: how far along a move is at share `t` of its time, both 0 to 1. */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
}

/**
 * The anchor for a scroll position. Above the first page (its margin) is the
 * first page's top; in a gap between pages it is the next page's top.
 *
 * @param pages in document order
 */
export function scrollAnchor(pages: PageBox[], scrollTop: number): PdfAnchor {
  for (let page = 0; page < pages.length; page += 1) {
    const { top, height } = pages[page];
    if (scrollTop < top + height) {
      const offset = height > 0 ? (scrollTop - top) / height : 0;
      return { page, offset: Math.min(1, Math.max(0, offset)) };
    }
  }
  return pages.length ? { page: pages.length - 1, offset: 1 } : { page: 0, offset: 0 };
}

/**
 * The scroll position that puts `anchor` back at the top edge. An anchor on a
 * page the document no longer has goes to the last page's end.
 *
 * @param pages in document order
 */
export function anchorScrollTop(pages: PageBox[], anchor: PdfAnchor): number {
  if (!pages.length) return 0;
  if (anchor.page >= pages.length) {
    const last = pages[pages.length - 1];
    return last.top + last.height;
  }
  const { top, height } = pages[anchor.page];
  // Page 0 at offset 0 keeps the margin above it in view.
  if (anchor.page === 0 && anchor.offset === 0) return 0;
  return top + anchor.offset * height;
}
