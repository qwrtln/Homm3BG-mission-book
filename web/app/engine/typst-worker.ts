// The Typst compiler, in a worker of its own. It fetches the book's files from
// the repository as the compiler asks for them, so no list of them exists.

import { createTypstCompiler, type TypstCompiler, type TypstWorld } from "@myriaddreamin/typst.ts/compiler";
import { loadFonts, withAccessModel } from "@myriaddreamin/typst.ts/options.init";
import wasmUrl from "@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm?url";
import { type Diagnostic, FONT_FILES } from "../../shared/build-plan.ts";
import { type DownloadProgress, WASM_BYTES } from "../../shared/download-progress.ts";
import { encodePng, type Faded, fadedPictures } from "../../shared/faded.ts";
import { isLanguage, translatedPath } from "../../shared/languages.ts";
import { type PlacedMap, placedMaps } from "../../shared/map-place.ts";
import { addedFiles, COMMON_FILES, namedAssets } from "../../shared/prefetch.ts";
import { type CompilerCacheDeps, dropKept, fetchKept } from "../../shared/wasm-cache.ts";

/** What the page sends: first where the book is, then one job per build. */
export type EngineRequest =
  | { type: "init"; bookUrl: string }
  | {
      type: "compile";
      id: number;
      main: string;
      inputs: Record<string, string>;
      /** where the compiler reads the scenario: translatedPath for a language other than English */
      source: string;
      /** files that stand in for, or beside, the repository's: the editor's text and the uploads */
      files: { path: string; content: string | Uint8Array }[];
    }
  /** Compiles the repository's copy to fill the caches. Nothing answers. */
  | { type: "warm"; main: string; inputs: Record<string, string>; source: string };

/** What the worker answers. `ready` and `failed` answer init. */
export type EngineReply =
  | { type: "ready" }
  | { type: "failed"; message: string }
  /** a warm-up met a failed download or broke the compiler: this worker must not serve a build */
  | { type: "spoiled" }
  | ({ type: "progress" } & DownloadProgress)
  | {
      type: "compiled";
      id: number;
      pdf: Uint8Array | null;
      diagnostics: Diagnostic[];
      /** the pinned maps of the built pages; empty when the build or the query failed */
      maps: PlacedMap[];
      stale?: boolean;
    };

// The page's tsconfig has no WebWorker lib, so the two members used are named here.
const worker = self as unknown as {
  onmessage: ((event: MessageEvent<EngineRequest>) => void) | null;
  postMessage(reply: EngineReply, transfer?: Transferable[]): void;
};

let bookUrl = "";

const files = new Map<string, Uint8Array | null>();
// Set when a download failed in a way that may pass. The compiler remembers a
// missing file for its whole life, so the page then needs a new worker.
let stale = false;

/** Where the repository serves a file. */
function fileUrl(path: string): string {
  return bookUrl + path.split("/").map(encodeURIComponent).join("/");
}

const progress: DownloadProgress = { compiler: 0, done: 0, total: 0 };

function report(change: Partial<DownloadProgress>): void {
  Object.assign(progress, change);
  worker.postMessage({ type: "progress", ...progress });
}

const compilerUrl = new URL(wasmUrl, import.meta.url).href;
// The dev server's address for the compiler has no hash, so a copy could be out of date.
const compilerCaches: CompilerCacheDeps["caches"] = import.meta.env.DEV ? undefined : self.caches;

/** The compiler's download, reporting each percent that arrives. */
function counted(response: Response): Response {
  if (!response.ok || !response.body) return response;
  let received = 0;
  const count = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      const compiler = Math.min(99, Math.floor((received / WASM_BYTES) * 100));
      if (compiler !== progress.compiler) report({ compiler });
      controller.enqueue(chunk);
    },
    flush: () => report({ compiler: 100 }),
  });
  return new Response(response.body.pipeThrough(count), { headers: { "content-type": "application/wasm" } });
}

// Downloads under way, by path: one fetch per file, whoever asks.
const fetching = new Map<string, Promise<void>>();

/**
 * Fetches files ahead of the compiler, all at once. A download that fails for
 * now is left to read(), which tries again.
 */
function prefetch(paths: Iterable<string>): Promise<unknown> {
  return Promise.all(
    [...paths].map((path) => {
      const key = `/${path}`;
      if (files.has(key)) return undefined;
      let pending = fetching.get(key);
      if (!pending) {
        pending = fetch(fileUrl(key))
          .then(async (response) => {
            if (response.ok) files.set(key, new Uint8Array(await response.arrayBuffer()));
            else if (response.status === 404) files.set(key, null);
          })
          .catch(() => {})
          .finally(() => {
            fetching.delete(key);
            report({ done: progress.done + 1 });
          });
        fetching.set(key, pending);
        report({ total: progress.total + 1 });
      }
      return pending;
    }),
  );
}

/** A file's text, once fetched; empty when there is none. */
function fetched(path: string): string {
  return new TextDecoder().decode(files.get(`/${path}`) ?? undefined);
}

// What every build reads, fetched while the compiler loads.
let common: Promise<unknown> = Promise.resolve();

async function prefetchCommon(): Promise<void> {
  await prefetch(COMMON_FILES);
  await prefetch(["main.typ", "draft-scenarios/drafts.typ"].flatMap((book) => addedFiles(fetched(book))));
}

/** Fetches what one scenario names; `text` stands for the repository's copy. */
async function prefetchScenario(path: string, text?: string): Promise<void> {
  if (text === undefined) await prefetch([path]);
  await prefetch(namedAssets(text ?? fetched(path)));
}

/** One repository file, or null. Synchronous, as the compiler asks; a worker may. */
function read(path: string): Uint8Array | null {
  let bytes = files.get(path);
  if (bytes === undefined) {
    const request = new XMLHttpRequest();
    request.open("GET", fileUrl(path), false);
    request.responseType = "arraybuffer";
    try {
      request.send();
    } catch {
      // No connection: the status stays 0.
    }
    bytes = request.status === 200 ? new Uint8Array(request.response) : null;
    files.set(path, bytes);
    if (request.status !== 200 && request.status !== 404) stale = true;
  }
  return bytes;
}

async function start(): Promise<TypstCompiler> {
  // Asked for first: it is the largest download, and need not wait for the fonts.
  const wasm = fetchKept(compilerUrl, { caches: compilerCaches, fetch: (url) => fetch(url) }).then(counted);
  wasm.catch(() => {}); // getModule reports the failure
  const fonts = await Promise.all(
    FONT_FILES.map(async (name) => {
      const response = await fetch(`${bookUrl}/assets/fonts/${name}`);
      if (!response.ok) throw new Error(`assets/fonts/${name}: ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    }),
  );
  const compiler = createTypstCompiler();
  try {
    await compiler.init({
      getModule: () => wasm,
      beforeBuild: [
        // No asset download: the book brings every font it names.
        loadFonts(fonts, { assets: false }),
        withAccessModel({
          getMTime: (path: string) => (read(path) ? new Date(0) : undefined),
          isFile: (path: string) => read(path) !== null,
          getRealPath: (path: string) => path,
          readAll: (path: string) => read(path) ?? undefined,
        }),
      ],
    });
  } catch (error) {
    // The kept copy may be the reason: the next start downloads it again.
    await dropKept(compilerUrl, compilerCaches);
    throw error;
  }
  return compiler;
}

let compiler: Promise<TypstCompiler> | null = null;

// Faded copies by the path the book looks for them at; null when one can't be made.
const faded = new Map<string, Uint8Array | null>();

async function fade({ path, opacity }: Faded): Promise<Uint8Array | null> {
  const source = read(`/assets/${path}`);
  if (!source) return null;
  const bitmap = await createImageBitmap(new Blob([source as Uint8Array<ArrayBuffer>]), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  for (let i = 3; i < data.length; i += 4) data[i] = Math.round((data[i] * opacity) / 100);
  return encodePng(bitmap.width, bitmap.height, data);
}

/** Maps the faded pictures the scenario asks for and names them to the book. */
async function mapFaded(typst: TypstCompiler, text: string, replaced: Set<string>): Promise<string> {
  const ready: string[] = [];
  for (const picture of fadedPictures(text)) {
    if (replaced.has(`assets/${picture.path}`)) continue; // an upload stands in for it
    const key = `${picture.opacity}/${picture.path}`;
    let bytes = faded.get(key);
    if (bytes === undefined) {
      bytes = await fade(picture).catch(() => null); // the book's own fading then holds
      faded.set(key, bytes);
    }
    if (!bytes) continue;
    typst.mapShadow(`/cache/faded/${key}`, bytes);
    ready.push(key);
  }
  return ready.join(",");
}

/** Where lib/book.typ put the pinned maps. The PDF does not depend on it. */
async function queryMaps(world: TypstWorld): Promise<PlacedMap[]> {
  try {
    return placedMaps(await world.query({ selector: "<map-place>", field: "value" }));
  } catch {
    return [];
  }
}

/** Compiles `main` with the files mapped over the repository's. */
async function compilePdf(
  main: string,
  inputs: Record<string, string>,
  scenario: string,
  shadows: { path: string; content: string | Uint8Array }[],
  wantMaps: boolean,
) {
  const typst = await (compiler as Promise<TypstCompiler>);
  typst.resetShadow();
  const encoder = new TextEncoder();
  for (const { path, content } of shadows) {
    typst.mapShadow(`/${path}`, typeof content === "string" ? encoder.encode(content) : content);
  }
  const shadow = shadows.find(({ path }) => path === scenario)?.content ?? read(`/${scenario}`) ?? "";
  const text = typeof shadow === "string" ? shadow : new TextDecoder().decode(shadow);
  const ready = await mapFaded(typst, text, new Set(shadows.map(({ path }) => path)));
  // One world, so that the maps can be asked of the document the PDF is made from.
  const result = await typst.runWithWorld(
    { mainFilePath: `/${main}`, root: "/", inputs: { ...inputs, faded: ready } },
    async (world) => {
      const built = await world.compile({ diagnostics: "full" });
      const diagnostics = (built.diagnostics ?? []) as Diagnostic[];
      if (built.hasError) return { pdf: null, diagnostics, maps: [] };
      const maps = wantMaps ? await queryMaps(world) : [];
      const exported = await world.pdf({ diagnostics: "full" });
      const pdf = exported.result ?? null;
      return {
        pdf,
        diagnostics: [...((exported.diagnostics ?? []) as Diagnostic[]), ...diagnostics],
        maps: pdf ? maps : [],
      };
    },
  );
  // Without this, every version ever compiled stays in memory.
  await typst.evictCache(10);
  return result;
}

/** Answers one message. Never throws. */
async function handle(data: EngineRequest, ahead: Promise<unknown>): Promise<void> {
  if (data.type === "init") {
    compiler = start();
    try {
      await compiler;
      worker.postMessage({ type: "ready" });
    } catch (error) {
      worker.postMessage({ type: "failed", message: String(error) });
    }
    return;
  }
  // The compiler waits for each file with the whole worker stopped, so the
  // downloads under way must end first.
  await ahead;
  if (data.type === "warm") {
    try {
      await compilePdf(data.main, data.inputs, data.source, [], false);
    } catch {
      // Silent, but a compiler that threw may stay broken: the next answer says so.
      stale = true;
    }
    if (stale) worker.postMessage({ type: "spoiled" });
    return;
  }
  const { id, main, inputs, source } = data;
  try {
    const { pdf, maps, ...result } = await compilePdf(main, inputs, source, data.files, true);
    // The library has no way to say "not found": a missing file reads to the
    // compiler as a directory.
    const diagnostics = result.diagnostics.map((d) => ({
      ...d,
      message: d.message.replace("failed to load file (is a directory)", "file not found"),
    }));
    worker.postMessage({ type: "compiled", id, pdf, diagnostics, maps, stale }, pdf ? [pdf.buffer] : []);
  } catch (error) {
    const diagnostic = { path: "", range: "", severity: "error", message: `The compiler stopped: ${error}` };
    // A compiler that threw may stay broken, so the page starts a new one.
    worker.postMessage({ type: "compiled", id, pdf: null, diagnostics: [diagnostic], maps: [], stale: true });
  }
}

// Messages are handled one after the other: a compile shares the compiler's
// mapped files with any other, and one can arrive while another runs.
let queue = Promise.resolve();
let newest: EngineRequest | null = null;
worker.onmessage = ({ data }) => {
  newest = data;
  // Downloads start on arrival, not on the message's turn: the compiler may
  // still be loading, or busy.
  let ahead: Promise<unknown> = Promise.resolve();
  if (data.type === "init") {
    bookUrl = data.bookUrl;
    common = prefetchCommon();
  } else {
    const path = data.source;
    const content = data.type === "compile" ? data.files.find((file) => file.path === path)?.content : undefined;
    const text = typeof content === "string" ? content : undefined;
    // The book imports its short texts from the language's own copy.
    const { lang } = data.inputs;
    const texts = isLanguage(lang) && lang !== "en" ? [translatedPath("sections/language_metadata.typ", lang)] : [];
    ahead = Promise.all([common, prefetch(texts), prefetchScenario(path, text)]);
  }
  queue = queue.then(() => {
    // A pick changed since, or a build came: the warm-up would only hold that up.
    if (data.type === "warm" && data !== newest) return;
    return handle(data, ahead);
  });
};
