# Tests for the web scenario builder

Two tiers. Dependencies come from `web/package.json` (Playwright for tier 2);
tier 1 needs none beyond Node. Tier 1 runs on Node's built-in test runner
(`node:test`) and `node:assert`. Every test, helper and tool is TypeScript.

## Tier 1: unit tests

Pure logic, no DOM and no network. Run them from `web/`:

```sh
npm run test:unit
```

The script is `node --test "tests/unit/**/*.test.ts"`. Node expands that
pattern itself, so keep the quotes. There is no configuration file. Node runs
the `.ts` files on its native type stripping.

The pattern is spelled out rather than passed as the directory
(`node --test web/tests/unit/`) because only Node 25 and later expand a
directory argument. On Node 22 and 24 the directory is taken for a test file
and the run fails with `Cannot find module`.

## Type-checking the tests

`tests/tsconfig.json` extends `web/tsconfig.json`, with Node and DOM types, and
is the third project of `npm run typecheck`. `tests/globals.d.ts` declares the
globals the stub engine and the tests hang on `globalThis` (read inside
`page.evaluate`); the app's own probe hooks are in `web/types/globals.d.ts`.
Keep both in step with what the tests read.

## Tier 2: integration tests

The real app, built and loaded in headless Chromium and driven by Playwright.
Real DOM, real bundle, real event wiring. Run them from `web/`:

```sh
npm run test:e2e
```

Once, before the first run:

```sh
npm ci                             # in web/
npx playwright install chromium    # Playwright's own browser build
```

The Playwright `webServer` runs `npm run build` and then
serves `web/dist/`, so the tests run against the production output. Tier 1 is
never gated behind tier 2.

### The pieces

- `playwright.config.ts` — `testDir: ./integration`, `testMatch:
  **/*.test.ts`, Chromium only. Its `webServer` builds the app, starts the
  static server and waits on `/web/app/`, not on `/`: the server 404s at the
  root, so a health-check against `baseURL` alone times out.
- `driver/static-server.ts` and `driver/serve.ts` — a dependency-free
  `node:http` server. It maps `/web/app/` to `web/dist/`, serves `/web/repo/`
  from the repository root and the rest of `web/` where it sits. `serve.ts` is
  the entry point `webServer` runs; `PORT` overrides the default 8322.
- `helpers/editor.ts` — `editorText(page)`, `setEditorText(page, text)`,
  `editorCursor(page)` and the rest of the reads and writes a test needs on the
  source editor, built on `window.__editor`. A test never reaches into the
  editor's own markup for its text: only the lines in view are drawn. The
  suggestion list is `completionList(page)`, the find bar `searchPanel(page)`.
- `stubs/` — `installEngineStub(page)`, `installGithubStub(page, routes)`,
  `forbidRawDownloads(page, errors)` and `turnAutoBuildOff(page)` in
  `install-stubs.ts`.
  `typst-worker-stub.js` is the compiler stand-in the page loads, so it stays
  plain JavaScript.

### Keep it fast

Loading the app and opening the workspace takes most of a short test's time, and
the suite is bound by the CPU, so a page load saved is time saved.

- Assertions on one state of the app share one test, each in a `test.step()`
  with a name, so a failure still says what broke. Start a new test when it needs
  other stored data, other GitHub routes or a state that is hard to undo.
- `enterWorkspace()` ends with a built PDF. Do not build again to get one.
- Check a fact once. Before a new test, look for one that already ends there.
- Never sit through a delay of the app: `page.clock` skips it.
- Tests run with reduced motion, which skips the fade into the workspace. A test
  about motion sets `test.use({ contextOptions: { reducedMotion: "no-preference" } })`.
- No trace is recorded locally: pass `--trace on` to get one. On CI a failed
  test runs once more with a trace, and passing then still fails the run.

### The compiler is stubbed, never loaded

No test compiles a real PDF or loads the compiler's WASM. `installEngineStub`
adds `stubs/typst-worker-stub.js` to the page before the app: it replaces the
`Worker` named `typst` and leaves every other worker alone. The app's own code
is not changed, not branched, and not aware of it. The stub records every
message on `globalThis.__stubEngineCalls`, so a test can assert the app asked
for a compile without one happening. A warm request is recorded as
`Worker.warm` and gets no answer. A test that needs a compile in flight, to
press Stop on, sets `globalThis.__stubCompileHold` to a promise, and every
compile waits on it. `globalThis.__stubCompileResult` replaces the answer. By
default a compile answers with a real three-page PDF that pdf.js can draw; its
bytes are on `globalThis.__stubPdfBytes`.

**Install the stubs before `page.goto`.** Navigate first and the real worker is
already in flight, and the compiler starts downloading.

`installGithubStub` works the same way for `api.github.com`. An unstubbed call
is fulfilled with a 599 naming the method and URL, so it fails loudly instead of
reaching the real API.

The app downloads no published PDF. `forbidRawDownloads` records any request
to `raw.githubusercontent.com` as a page error. `turnAutoBuildOff` stores
`off` under `wasm-scenario-builder:auto-build` unless a value is there, so no
build starts after an edit unless the test turns it on. `muteDownloadCallout`
keeps the feedback dialog that follows a download away in the same manner.

A contributor's first save opens a dialog that suggests a pull request. A test
that goes on after such a save calls `muteSubmitReminder` with the branch it
saves to, before the page loads.

### Opening builds

Opening a scenario starts a build, so the workspace ends on "Built 3 pages in
…s." with pages drawn; `enterWorkspace()` in `integration/workspace.ts` waits
for that. A test that needs the first build in flight calls `holdCompiles()`
before it opens, and `enterWorkspace(page, { wait: false })`. One that needs an
empty pane then calls `stopOpeningBuild()`. One that needs its own first result
sets `__stubCompileResult` before it opens (`compileBlankPages()`).

## Conventions

- **File name**: `<subject>.test.ts`, named after the module or the area under
  test, in `web/tests/unit/`.
- **Extension**: `.ts`, always, for tests, helpers and tools alike. The one
  exception is the page-side stub, `typst-worker-stub.js`.
- **Imports**: tier 1 imports the application's modules by relative path —
  `import { planBuild } from "../../shared/build-plan.ts";`. No loader, no
  transform, no import map. Node reads `.ts` modules on its native type
  stripping, and `.js` ones as plain ES modules (`web/package.json` has
  `"type": "module"`).
- **App internals in tier 2**: the page is bundled, so a test cannot `import()`
  a module from it. Read `globalThis.__state` (a getter for
  `store.getState()`) and `globalThis.__localStore` (installed by
  `app/main.tsx`) inside `page.evaluate`.
- **What belongs in tier 1**: a module Node can import without a DOM. Today that
  means `web/shared/build-plan.ts`, plus helpers in `web/app/modules/` that only
  touch the DOM *inside* a function body, never at import time.
- **Fixtures**: inline strings for logic tests, so an assertion states exactly
  what it tests. `real-book.test.ts` is the exception: it reads the
  repository's own `.typ` files through `helpers/repo.ts`, and asserts only
  invariants — never a specific scenario title — so writing a new scenario does
  not break it, while a parser regression does.
