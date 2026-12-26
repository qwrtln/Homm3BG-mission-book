// Ambient declarations for the test-only globals the integration tests set and
// read inside `page.evaluate` callbacks. They run in the page, where
// tests/stubs/typst-worker-stub.js and the tests themselves hang them on
// `globalThis`. The app's own probe hooks (`window.__editor` and the rest) are
// declared in types/globals.d.ts.

interface StubEngineCall {
  method: string;
  args: unknown[];
}

/** The compile request the app sends the compiler worker. */
interface StubCompileOptions {
  main: string;
  inputs: Record<string, string>;
  files: { path: string; content: Uint8Array | string }[];
}

/** What the worker answers: a PDF, or null and the diagnostics. */
interface StubCompileResult {
  pdf: Uint8Array | null;
  diagnostics: { path: string; range: string; severity: string; message: string }[];
  /** where the pinned maps stand; none without it */
  maps?: import("../shared/map-place.ts").PlacedMap[];
  /** the compiler broke down, or a download failed: the page starts a new one */
  stale?: boolean;
}

interface BuildStateSnapshot {
  disabled: boolean;
  label: string | null;
  stop: boolean;
  progressShown: boolean;
}

/** Recorded by typst-worker-stub.js: every call the app made to the engine. */
declare var __stubEngineCalls: StubEngineCall[] | undefined;
/** The stub's default PDF, as plain numbers so it survives `page.evaluate`. */
declare var __stubPdfBytes: number[];
/** While set, every compile waits on it before answering. */
declare var __stubCompileHold: Promise<unknown> | null | undefined;
/** Answers each compile in place of the stub's default result. */
declare var __stubCompileResult:
  | ((options: StubCompileOptions) => StubCompileResult | Promise<StubCompileResult>)
  | undefined;
/** Releases `__stubCompileHold`, set by the test that created the hold. */
declare var __releaseCompileHold: (() => void) | undefined;
declare var __buildStates: BuildStateSnapshot[] | undefined;
declare var __lastDefaultPrevented: boolean | null | undefined;
/** The app's store state, read through `window.__state` (types/globals.d.ts). */
declare var __state: import("../app/store.ts").AppState | undefined;
declare var __localStore: Window["__localStore"];

/** The stub compiler worker that runs; reply() sends the page a message as the real one would. */
declare var __stubEngine: { reply(data: unknown): void } | undefined;
