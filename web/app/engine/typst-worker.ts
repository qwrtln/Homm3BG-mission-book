// The Typst compiler, in a worker of its own. It fetches the book's files from
// the repository as the compiler asks for them, so no list of them exists.

import { createTypstCompiler, type TypstCompiler } from "@myriaddreamin/typst.ts/compiler";
import { loadFonts, withAccessModel } from "@myriaddreamin/typst.ts/options.init";
import wasmUrl from "@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm?url";
import { type Diagnostic, FONT_FILES } from "../../shared/build-plan.ts";

/** What the page sends: first where the book is, then one job per build. */
export type EngineRequest =
  | { type: "init"; bookUrl: string }
  | {
      type: "compile";
      id: number;
      main: string;
      inputs: Record<string, string>;
      /** files that stand in for, or beside, the repository's: the editor's text and the uploads */
      files: { path: string; content: string | Uint8Array }[];
    };

/** What the worker answers. `ready` and `failed` answer init. */
export type EngineReply =
  | { type: "ready" }
  | { type: "failed"; message: string }
  | { type: "compiled"; id: number; pdf: Uint8Array | null; diagnostics: Diagnostic[]; stale?: boolean };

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

/** One repository file, or null. Synchronous, as the compiler asks; a worker may. */
function read(path: string): Uint8Array | null {
  let bytes = files.get(path);
  if (bytes === undefined) {
    const request = new XMLHttpRequest();
    request.open("GET", bookUrl + path.split("/").map(encodeURIComponent).join("/"), false);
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
  const fonts = await Promise.all(
    FONT_FILES.map(async (name) => {
      const response = await fetch(`${bookUrl}/assets/fonts/${name}`);
      if (!response.ok) throw new Error(`assets/fonts/${name}: ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    }),
  );
  const compiler = createTypstCompiler();
  await compiler.init({
    getModule: () => fetch(wasmUrl),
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
  return compiler;
}

let compiler: Promise<TypstCompiler> | null = null;

worker.onmessage = async ({ data }) => {
  if (data.type === "init") {
    bookUrl = data.bookUrl;
    compiler = start();
    try {
      await compiler;
      worker.postMessage({ type: "ready" });
    } catch (error) {
      worker.postMessage({ type: "failed", message: String(error) });
    }
    return;
  }
  const { id, main, inputs } = data;
  try {
    const typst = await (compiler as Promise<TypstCompiler>);
    typst.resetShadow();
    const encoder = new TextEncoder();
    for (const { path, content } of data.files) {
      typst.mapShadow(`/${path}`, typeof content === "string" ? encoder.encode(content) : content);
    }
    const result = await typst.compile({
      mainFilePath: `/${main}`,
      root: "/",
      inputs,
      format: 1, // PDF
      diagnostics: "full",
    });
    // Without this, every version ever compiled stays in memory.
    await typst.evictCache(10);
    const pdf = result.result ?? null;
    // The library has no way to say "not found": a missing file reads to the
    // compiler as a directory.
    const diagnostics = ((result.diagnostics ?? []) as Diagnostic[]).map((d) => ({
      ...d,
      message: d.message.replace("failed to load file (is a directory)", "file not found"),
    }));
    worker.postMessage({ type: "compiled", id, pdf, diagnostics, stale }, pdf ? [pdf.buffer] : []);
  } catch (error) {
    const diagnostic = { path: "", range: "", severity: "error", message: `The compiler stopped: ${error}` };
    // A compiler that threw may stay broken, so the page starts a new one.
    worker.postMessage({ type: "compiled", id, pdf: null, diagnostics: [diagnostic], stale: true });
  }
};
