import assert from "node:assert/strict";
import { test } from "node:test";
import { COMPILER_CACHE, type CompilerCacheDeps, dropKept, fetchKept } from "../../shared/wasm-cache.ts";

const OLD = "https://example.test/assets/compiler-old.wasm";
const NEW = "https://example.test/assets/compiler-new.wasm";

/** A browser's cache in memory, and a server that counts its downloads. */
function browser({ status = 200, putFails = false } = {}) {
  const kept = new Map<string, string>();
  const downloads: string[] = [];
  const cache = {
    match: async (url: string) => (kept.has(url) ? new Response(kept.get(url)) : undefined),
    keys: async () => [...kept.keys()].map((url) => new Request(url)),
    delete: async (key: string | Request) => kept.delete(typeof key === "string" ? key : key.url),
    put: async (url: string, response: Response) => {
      if (putFails) throw new DOMException("full", "QuotaExceededError");
      kept.set(url, await response.text());
    },
  } as unknown as Cache;
  const deps: CompilerCacheDeps = {
    caches: {
      open: async (name) => {
        assert.equal(name, COMPILER_CACHE);
        return cache;
      },
    },
    fetch: async (url) => {
      downloads.push(url);
      return new Response(`bytes of ${url}`, { status });
    },
  };
  return { deps, kept, downloads };
}

/** Lets the copy, which nobody waits for, be written. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 5));

test("the second start reads the kept copy", async () => {
  const { deps, downloads } = browser();
  const first = await (await fetchKept(NEW, deps)).text();
  await settled();
  assert.equal(await (await fetchKept(NEW, deps)).text(), first);
  assert.deepEqual(downloads, [NEW]);
});

test("a new compiler is downloaded, and replaces the old copy", async () => {
  const { deps, kept, downloads } = browser();
  kept.set(OLD, "old bytes");
  assert.equal(await (await fetchKept(NEW, deps)).text(), `bytes of ${NEW}`);
  await settled();
  assert.deepEqual(downloads, [NEW]);
  assert.deepEqual([...kept.keys()], [NEW]);
});

test("a failed download is not kept, and leaves the old copy", async () => {
  const { deps, kept } = browser({ status: 503 });
  kept.set(OLD, "old bytes");
  assert.equal((await fetchKept(NEW, deps)).status, 503);
  await settled();
  assert.deepEqual([...kept.keys()], [OLD]);
});

test("a browser that keeps nothing still gets the compiler", async () => {
  const full = browser({ putFails: true });
  assert.equal(await (await fetchKept(NEW, full.deps)).text(), `bytes of ${NEW}`);
  await settled();

  const { deps } = browser();
  const blocked = { open: () => Promise.reject(new DOMException("blocked", "SecurityError")) };
  for (const caches of [undefined, blocked]) {
    assert.equal(await (await fetchKept(NEW, { ...deps, caches })).text(), `bytes of ${NEW}`);
    await dropKept(NEW, caches);
  }
});

test("a dropped copy is downloaded again", async () => {
  const { deps, downloads } = browser();
  await fetchKept(NEW, deps);
  await settled();
  await dropKept(NEW, deps.caches);
  await fetchKept(NEW, deps);
  assert.deepEqual(downloads, [NEW, NEW]);
});

test("a copy still being written is dropped too", async () => {
  const { deps, kept } = browser();
  await fetchKept(NEW, deps);
  await dropKept(NEW, deps.caches); // at once: the write has not landed
  await settled();
  assert.deepEqual([...kept.keys()], []);
});
