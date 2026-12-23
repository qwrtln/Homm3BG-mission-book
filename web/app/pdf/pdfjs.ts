// pdf.js is imported lazily, when the first PDF shows, so a page load that
// never reaches a PDF never fetches its chunk or its worker.
export type PdfJsModule = typeof import("pdfjs-dist");
export type PdfLoadingTask = import("pdfjs-dist").PDFDocumentLoadingTask;
export type PdfWorker = import("pdfjs-dist").PDFWorker;
export type PdfDocument = import("pdfjs-dist").PDFDocumentProxy;

let pdfjsReady: Promise<PdfJsModule> | null = null;

/** Loads pdf.js and points it at its worker, once. A failed load is tried again by the next call. */
export function loadPdfJs(): Promise<PdfJsModule> {
  pdfjsReady ??= Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]).then(
    ([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    },
    (error) => {
      pdfjsReady = null; // let the next PDF try again
      throw error;
    },
  );
  return pdfjsReady;
}

// Starting a pdf.js worker takes longer than drawing a page, so the pane's
// documents share one. Destroying a document leaves it running.
let paneWorker: PdfWorker | null = null;

/** Loads pdf.js and starts the pane's worker, so the next document opens at once. */
export async function warmPdfJs(): Promise<PdfWorker> {
  const pdfjs = await loadPdfJs();
  paneWorker ??= new pdfjs.PDFWorker();
  return paneWorker;
}

/** Ends the pane's worker, and every document open in it. The next document starts a new one. */
export function dropPaneWorker(): void {
  paneWorker?.destroy();
  paneWorker = null;
}

/**
 * Hands PDF bytes to pdf.js. It sends its data to a worker, which detaches it, so this copy is its own and the blob stays whole.
 *
 * @param options ownWorker gives the document a worker of its own, which ends with it: long work there does not hold up the pane
 */
export async function openDocument(
  blob: Blob,
  { ownWorker = false }: { ownWorker?: boolean } = {},
): Promise<{ task: PdfLoadingTask; ready: Promise<PdfDocument> }> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await blob.arrayBuffer());
  const worker = ownWorker ? undefined : await warmPdfJs();
  const task = pdfjs.getDocument({ data, verbosity: 0, worker });
  return { task, ready: task.promise };
}
