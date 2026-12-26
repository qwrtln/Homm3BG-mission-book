// The compiler's download, kept in the browser's Cache API. The host gives every
// file a new ETag on each deploy, so the HTTP cache alone would download the
// same compiler again after each one. Its address holds a hash of its content,
// so a copy kept under it is never out of date. Free of the DOM, so Node can test it.

/** The one cache this app opens. Other sites of the same owner share the origin. */
export const COMPILER_CACHE = "wasm-scenario-builder:compiler";

/** What the cache is used through. */
export interface CompilerCacheDeps {
  /** undefined where the page is not served securely */
  caches: Pick<CacheStorage, "open"> | undefined;
  fetch(url: string): Promise<Response>;
}

// The copy being written, if any; it never rejects.
let writing: Promise<void> = Promise.resolve();

/** Keeps a copy of the response, and drops the copies of older compilers. */
async function keep(cache: Cache, url: string, response: Response): Promise<void> {
  // Older ones first: the browser may not have room for both.
  for (const request of await cache.keys()) if (request.url !== url) await cache.delete(request);
  await cache.put(url, response);
}

/**
 * The file at `url`: the kept copy, else a download, which is kept for the next
 * time. A browser that keeps nothing (blocked or full storage) downloads it.
 *
 * @param url absolute, and new whenever the content is
 */
export async function fetchKept(url: string, { caches, fetch }: CompilerCacheDeps): Promise<Response> {
  let cache: Cache | undefined;
  try {
    cache = await caches?.open(COMPILER_CACHE);
    const kept = await cache?.match(url, { ignoreVary: true });
    if (kept) return kept;
  } catch {
    cache = undefined;
  }
  const response = await fetch(url);
  // Not awaited: the compiler starts from the same bytes as they arrive.
  if (cache && response.ok) writing = keep(cache, url, response.clone()).catch(() => {});
  return response;
}

/**
 * Drops the kept copy, after a start that failed: it may be the reason. Waits
 * for a copy still being written, which would otherwise land after the drop.
 */
export async function dropKept(url: string, caches: CompilerCacheDeps["caches"]): Promise<void> {
  await writing;
  try {
    await (await caches?.open(COMPILER_CACHE))?.delete(url, { ignoreVary: true });
  } catch {
    // Blocked storage: nothing was kept.
  }
}
