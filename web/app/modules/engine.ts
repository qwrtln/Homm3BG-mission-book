// The page's side of the compiler worker. One worker serves every build; Stop
// ends it, and a fresh one starts for the next.

import { isLatexDraft, planBuild } from "../../shared/build-plan.ts";
import type { EngineReply, EngineRequest } from "../engine/typst-worker.ts";
import { store } from "../store.ts";
import { REPO } from "./config.ts";

/** What one build asks of the compiler. */
export type CompileJob = Omit<Extract<EngineRequest, { type: "compile" }>, "type" | "id">;

export type CompileResult = Extract<EngineReply, { type: "compiled" }>;

interface Engine {
  worker: Worker;
  ready: Promise<void>;
  /** set once the compiler can compile */
  started: boolean;
  /** what waits for the running compile, by its id */
  pending: Map<number, { resolve: (result: CompileResult) => void; reject: (error: Error) => void }>;
}

let engine: Engine | null = null;
let nextId = 0;
/** The path the running worker was last warmed on. */
let warmed: string | null = null;

function startEngine(): Engine {
  // Vite bundles the worker from this exact expression; the tests stand in for it by its name.
  const worker = new Worker(new URL("../engine/typst-worker.ts", import.meta.url), { type: "module", name: "typst" });
  const started: Engine = { worker, ready: Promise.resolve(), started: false, pending: new Map() };
  store.setState({ download: null }); // the last worker's counts are not this one's
  const fail = (message: string): Error => {
    const error = new Error(message);
    worker.terminate();
    if (engine === started) {
      engine = null; // let the next start try again
      warmed = null;
    }
    for (const waiting of started.pending.values()) waiting.reject(error);
    started.pending.clear();
    return error;
  };
  started.ready = new Promise<void>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<EngineReply>) => {
      if (data.type === "ready") {
        started.started = true;
        resolve();
      } else if (data.type === "progress") {
        const { type, ...download } = data;
        store.setState({ download });
      } else if (data.type === "failed") {
        reject(fail(`The compiler did not start: ${data.message}`));
      } else if (data.type === "spoiled") {
        // A build already waiting gets its own answer, which says the same.
        if (engine === started && !started.pending.size) restartEngine();
      } else {
        started.pending.get(data.id)?.resolve(data);
        started.pending.delete(data.id);
        // A download failed in this worker, or its compiler broke: start a new one.
        if (data.stale) restartEngine();
      }
    };
    worker.onerror = (event) => reject(fail(event.message || "The compiler could not be loaded."));
  });
  worker.postMessage({
    type: "init",
    bookUrl: new URL(REPO, document.baseURI).href,
  } satisfies EngineRequest);
  return started;
}

/** Whether a build can compile at once. */
export function engineReady(): boolean {
  return engine?.started ?? false;
}

/**
 * Resolves once the compiler can compile, starting it on the first call and
 * sharing that one start with every later caller.
 */
export function ensureEngine(): Promise<void> {
  engine ??= startEngine();
  return engine.ready;
}

/**
 * Compiles the repository's copy of a scenario and throws the result away, so
 * that its files are fetched and cached before it opens. Nothing answers, and
 * a failure says nothing: the next build reports it.
 */
export function warmCompiler(path: string): void {
  if (path === warmed || isLatexDraft(path)) return;
  ensureEngine().catch(() => {}); // errors surface at the next Build
  warmed = path;
  engine?.worker.postMessage({ type: "warm", ...planBuild(path) } satisfies EngineRequest);
}

/** Compiles one job. Call after ensureEngine(). */
export function compile(job: CompileJob): Promise<CompileResult> {
  const running = engine;
  if (!running) return Promise.reject(new Error("The compiler is not running."));
  const id = (nextId += 1);
  return new Promise((resolve, reject) => {
    running.pending.set(id, { resolve, reject });
    running.worker.postMessage({ type: "compile", id, ...job } satisfies EngineRequest);
  });
}

/**
 * Throws the compiler away mid-compile, so it stops using the CPU, and starts
 * a fresh one warming for the next Build.
 */
export function restartEngine(): void {
  engine?.worker.terminate();
  engine = null;
  warmed = null;
  ensureEngine().catch(() => {}); // errors surface at the next Build, as on page load
}
