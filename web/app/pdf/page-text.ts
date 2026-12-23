// The text runs of a PDF page, as pdf.js extracts them, in PDF points from the
// page's top-left: what a double-click and the change marks read. A glyph is a
// picture, so it takes its run from the name the PDF tags it with and the place
// it is drawn at.

import { type ContentItem, glyphRuns, markedBoxes } from "../../shared/glyph-runs.ts";
import type { TextRun } from "../../shared/page-match.ts";
import { loadPdfJs, openDocument, type PdfDocument } from "./pdfjs.ts";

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
 */
export async function pageText(doc: PdfDocument, number: number): Promise<TextRun[]> {
  const page = await doc.getPage(number);
  const viewport = page.getViewport({ scale: 1 });
  const glyphs = glyphNames((await page.getStructTree()) as StructNode | null);
  const content = await page.getTextContent({ includeMarkedContent: true });
  const boxes = glyphs.size ? markedBoxes(await page.getOperatorList(), (await loadPdfJs()).OPS) : new Map();
  return glyphRuns(content.items as ContentItem[], glyphs, boxes, (x, y) => viewport.convertToViewportPoint(x, y));
}

/** Every page's text runs of a PDF, through a loading task of its own. */
export async function documentText(blob: Blob): Promise<TextRun[][]> {
  const { task, ready } = await openDocument(blob, { pictures: false });
  try {
    const doc = await ready;
    const pages: TextRun[][] = [];
    for (let number = 1; number <= doc.numPages; number += 1) pages.push(await pageText(doc, number));
    return pages;
  } finally {
    task.destroy();
  }
}
