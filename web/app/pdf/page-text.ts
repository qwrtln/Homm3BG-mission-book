// The text runs of a PDF page, as pdf.js extracts them, in PDF points from the
// page's top-left: what a double-click and the change marks read. A glyph is a
// picture, so it takes its run from the name the PDF tags it with and the place
// it is drawn at.

import { type ContentItem, glyphRuns, markedBoxes } from "../../shared/glyph-runs.ts";
import type { TextRun } from "../../shared/page-match.ts";
import { PANE_INTENT } from "./pages.ts";
import { loadPdfJs, type PdfDocument } from "./pdfjs.ts";

interface StructNode {
  role?: string;
  alt?: string;
  id?: string;
  children?: StructNode[];
}

/** The glyph name of every tagged picture on a page, by its marked content id. */
function glyphNames(node: StructNode | null, names = new Map<string, string>(), alt?: string): Map<string, string> {
  if (!node) return names;
  const own = node.role === "Figure" && /^[a-z][\w-]*$/.test(node.alt ?? "") ? node.alt : alt;
  if (own && node.id) names.set(node.id, own);
  for (const child of node.children ?? []) glyphNames(child, names, own);
  return names;
}

/**
 * Reads one page's text runs.
 *
 * @param number 1-based page
 * @param options places false leaves the glyphs unplaced: finding them takes longer than all the rest
 */
export async function pageText(
  doc: PdfDocument,
  number: number,
  { places = true }: { places?: boolean } = {},
): Promise<TextRun[]> {
  const page = await doc.getPage(number);
  const viewport = page.getViewport({ scale: 1 });
  const [tree, content] = await Promise.all([
    page.getStructTree(),
    page.getTextContent({ includeMarkedContent: true }),
  ]);
  const glyphs = glyphNames(tree as StructNode | null);
  const boxes =
    places && glyphs.size
      ? markedBoxes(await page.getOperatorList({ intent: PANE_INTENT }), (await loadPdfJs()).OPS)
      : null;
  return glyphRuns(content.items as ContentItem[], glyphs, boxes, (x, y) => viewport.convertToViewportPoint(x, y));
}
