// What the page says while the compiler and the book's files download. Free of
// the DOM, so Node can test it.

/** The size of the compiler's WASM file, unpacked. Tier 1 holds it to the package's. */
export const WASM_BYTES = 30_167_169;

export interface DownloadProgress {
  /** how much of the compiler has arrived, 0 to 100 */
  compiler: number;
  /** of the book's files asked for so far */
  done: number;
  total: number;
}

/** The step the download is on; null when nothing is left to download. */
export function downloadPhase(progress: DownloadProgress | null): string | null {
  if (!progress) return null;
  if (progress.compiler < 100) return `Downloading the compiler, ${progress.compiler}%…`;
  if (progress.done < progress.total) return `Downloading the book, ${progress.done} of ${progress.total} files…`;
  return null;
}
