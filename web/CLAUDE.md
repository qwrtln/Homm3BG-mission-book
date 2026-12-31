# web/ — the scenario builder

Browser app: write a Mission Book scenario in Typst, compile it to PDF in the
browser (typst.ts, WASM), open a pull request. No local toolchain.

Built with Vite. `web/index.html` redirects to `web/app/index.html`, which
loads `web/app/main.tsx` as an ES module; `npm run build` bundles it into
`web/dist/`. The UI is React (one root, `App.tsx`), the shared state is Zustand
and the styling is Tailwind; see `web/app/CLAUDE.md`. All source is TypeScript.

## Compiler (typst.ts)

- `@myriaddreamin/typst.ts` and `typst-ts-web-compiler`, pinned npm packages.
  Keep both on one version. It must carry the Typst version that the book
  builds with (`run.sh`), or a scenario can lay out differently.
- `app/engine/typst-worker.ts` runs the compiler in a module worker.
  `app/modules/engine.ts` is the page's side: `ensureEngine()`, `compile()`,
  `warmCompiler()`, and `restartEngine()`, the only way to stop a compile. The
  worker handles its messages strictly one after the other.
- Every shown PDF is an in-app build; the app downloads no published PDF.
  Opening a Typst scenario starts one (`buildOpened()` in
  `modules/workspace.ts`), and picking one in the welcome screen compiles the
  repository's copy and throws it away, to fill the caches.
- The compiler's WASM is kept in the Cache API under its hashed address
  (`shared/wasm-cache.ts`): GitHub Pages gives every file a new ETag on each
  deploy, so the HTTP cache alone downloads it again. The dev server's address
  has no hash, so nothing is kept there.
- The worker fetches the book's files from `../repo/` when the compiler asks
  for them. The editor text and the uploads shadow files of the same path.
- Typst has no opacity for pictures, and the book's SVG stand-in is encoded
  anew on every build. The worker makes faded PNGs itself, in memory, for what
  the scenario fades (`shared/faded.ts`), maps them under `/cache/faded/` and
  names them in the `faded` input. `picture()` in `lib/book.typ` uses those;
  without the input it fades with the SVG, as every other build does. An upload
  is faded from its own bytes. Only PNGs are: a JPG with an opacity takes the SVG.
- A build compiles `main.typ` or `draft-scenarios/drafts.typ` with the
  `scenario` input, as `tools/build.sh -s` does (`planBuild()` in
  `shared/build-plan.ts`).
- The compiler gets the fonts of `FONT_FILES` only. Tier 1 fails when the list
  and `assets/fonts/` differ.
- Jump to source (`shared/page-match.ts`) and change marks
  (`shared/page-diff.ts`) work on the text pdf.js reads from the PDF. Glyphs are
  pictures there; `pdf/page-text.ts` adds them by their alt text, at the place
  the page draws them.
- `lib/book.typ` marks where maps and their captions stand with `<map-place>`
  metadata. The worker queries it with each build, `placedMaps()` in
  `shared/map-place.ts` checks it, and the `compiled` reply carries it as `maps`
  for dragging on the PDF. Change both ends together. Only a `#map` with a literal
  `at` and width, at top level or directly in `#columns`, can be dragged,
  so the wizard writes its maps that way, each on a page of its own.
- `shared/map-box.ts` copies the page's margins and columns from `lib/book.typ`.
- A `.tex` path is a draft from before the book moved to Typst. It opens, saves
  and downloads. It does not build, and `LatexNoticeDialog` says so.
- `web/app/main.tsx` calls `ensureEngine()` on page load. No test loads the
  compiler: the stub stands in for the worker.

## Scenario languages

A scenario can be in any language of `shared/languages.ts`. The interface stays
English.

- The source names its language: `#set text(lang: "pl")` under the import, none
  for English. Read it with `scenarioLanguage()`. Nothing else stores it.
- The path of a new scenario has no language in it. The book reads a Polish
  scenario from `<dir>/translated/pl/`, so `planBuild()` gives that path as
  `source`, and the build maps the editor's text there.
- `store.scenarioLanguage` is the welcome screen's choice. It picks the list,
  the blank templates and the wizard's wording, and not the open scenario's
  language.
- The picker offers complete translations only. `translations-index.ts` finds
  them in the `.po` files and builds them in as `virtual:translations`.
- The translated copies are generated and gitignored. The deploy and
  `web/serve.sh` run `tools/translate.sh`; CI does not, so a tier 2 test
  answers their requests itself.
- `shared/scenario-text/<lang>.ts` holds what the wizard writes, and
  `templates/<lang>/wizard.typ` what it fills. A tier 1 test keeps them in step.
- Only an English scenario can become a pull request: `submitBlockers()` answers
  "language" for any other, and the dialog behind Open PR stops there. Saving and
  downloading stay open to every language.
- The phrasebook shows the wording of the open scenario's language only. English
  is built in; another language is read from the complete translations when the
  dialog first opens (`modules/phrasebook.ts`). The English source beside each
  copy tells its sections apart, so no list of translated headings is needed.
  `shared/phrase-place.ts` picks the place of an inserted phrase: its own section,
  at the cursor when the cursor is there.
- The lines of the Starting Units list are a section of their own, though it
  stands under a bold label and no heading: `unitsLabel()` knows the label as
  each `shared/scenario-text/` writes it, and a phrase goes into that list.
- The start wizard opens the phrasebook too (`store.phrasebookTarget`): in the
  wizard's language, on the field's section, writing one line into the field
  (`insertWizardPhrase()`), never into the editor.
- The contradiction warnings and the capital-letter check know English only.

## Tests

Two tiers. Read `web/tests/README.md` before writing a test — it holds the
conventions (file naming, `.ts`, imports, fixtures, stubs, first-run setup).

- Keep tier 1's quotes and glob in the script: the directory form fails on
  Node 22 and 24. Never gate tier 1 behind tier 2.
- Tier 2 runs against the production build, so the page's modules are bundled.
  A test cannot `import()` an app module from the page: it reads the hooks
  `window.__state` (a getter for `store.getState()`) and `window.__localStore`
  (installed in `app/main.tsx`), like `window.__lastSaveTarget`.
- Never load the compiler; `web/tests/stubs/` stubs its worker.
- **Install the stubs before `page.goto`, never after** — navigate first and the
  real worker is already in flight.

CI is `.github/workflows/test-web.yaml`, on pull requests touching `web/**`:
`npm ci`, then type-check, lint and format, tier 1, tier 2.

## Layout

| Path | Holds |
| --- | --- |
| `web/shared/` | DOM-free logic, importable by Node, testable in tier 1 |
| `web/app/modules/` | App concerns, wired by `main.tsx`; DOM allowed |
| `web/app/github/` | The GitHub flow (sign-in, save, pull request, resume, `openRoute`); writes the store, wired by `initGithub()` |
| `web/types/` | Ambient `.d.ts` shared across the app |
| `web/tests/` | Both test tiers, in TypeScript; see `web/tests/README.md` |
| `web/app/engine/` | The compiler worker |
| `web/dist/`, `web/node_modules/` | Generated and gitignored. |
| `web/oauth-relay/` | Cloudflare Pages function for GitHub OAuth; deployed by `deploy-oauth-relay.yaml` |

- Logic that does not need the DOM goes in `web/shared/`.
- Touch the DOM only inside a function body, never at import time — tier 1
  imports these modules in Node.

## Module wiring

`web/app/main.tsx` is the only wiring point. A module exports `init<Name>()`;
nothing self-registers. Order is load-bearing:

1. `initCategory()`, then the one React render of `<App/>`, made synchronous
   with `flushSync`: the `init*()` calls after it find the page's DOM and its
   components' effects. `applyTheme(initialTheme())` comes after the render:
   the menu renders the theme from the store.
2. Synchronous: wizard, uploads, shortcuts.
3. `initGithub()` and `loadEntries()` return promises. Anything needing both
   waits on `Promise.allSettled([githubReady, entriesReady])` — see `openRoute`.
4. `ensureEngine()` fires eagerly, its rejection swallowed on purpose. Errors
   surface later at the call site.

## Types at boundaries

All of `web/` is TypeScript, checked by `tsc` (TypeScript 7, the `tsgo` binary)
in three projects: `web/tsconfig.json` (`strict`, browser code, no
`@types/node`), `tsconfig.node.json` (the Node-only tools) and
`tests/tsconfig.json` (the tests: Node and DOM types, extends the first).
CI runs `npm run typecheck` from `web/`.

- Tier 1 runs `.ts` modules and tests directly on Node's native type stripping, with no
  loader flag, so `tsconfig.json` sets `erasableSyntaxOnly` (no `enum`,
  `namespace` or constructor parameter properties), `verbatimModuleSyntax`
  (a type-only import spells out `import type`) and
  `allowImportingTsExtensions` (an import specifier names the real `.ts`
  file, e.g. `"../../shared/build-plan.ts"`, never a bare `.js` guess).
- `tests/globals.d.ts` declares the test-only globals the page-side tests use
  (`__stubEngineCalls` and the rest); `types/globals.d.ts` declares the app's
  own probe hooks.
- Every exported function in `web/shared/` and `web/app/modules/` carries a
  typed signature (parameter types and a return type). A doc comment says what
  it does, without repeating the type.
- Declare an injected dependency as an exported `interface`, naming every
  method the injection site calls. Never accept an unnamed object.
- Validate external payloads (GitHub responses, parsed `.typ`) at entry. No
  unchecked shape reaches `web/app/modules/`.
- A Node-only file (`web/glyph-usage.ts`) imports `process` from `node:process`
  explicitly rather than using it as a global, since `tsconfig.json` carries no
  Node globals.

## Dependencies and build

One manifest, `web/package.json`, with its lockfile, holds everything: the
app's libraries (`pdfjs-dist`, `client-zip`), the tools (Vite, TypeScript,
Biome) and the tests (Playwright). Node is pinned in `web/.nvmrc` (`engines.node`
matches). Run `npm ci` in `web/` once.

Scripts are in @web/package.json. `npm run dev` serves `/web/app/`;
`npm run build` writes `web/dist/`; `npm run test:e2e` (tier 2) builds first,
then tests `web/dist/`.

- Add a browser library with `npm install`, import it, and let the bundler
  place it. Lazy `import()` keeps a rarely used one (pdf.js, client-zip) out of
  the first load. Do not vendor it by hand.
- `web/vite.config.ts` has nine plugins, `react` and `tailwindcss` plus seven of
  its own: `out-of-bundle-assets` (dev only, serves `../repo/` from disk),
  `art` (builds `virtual:art`, the file names in `assets/art/`), `book-maps`
  (builds `virtual:book-maps`, the file names in `assets/maps/`, each with its
  saved layout's),
  `glyphs` (builds `virtual:glyphs`, the glyph names and use counts, from
  `glyph-usage.ts`), `phrasebook` (builds `virtual:phrasebook`, the rule wording
  of the Mission Book's scenarios, from `phrasebook-index.ts`; the dialog loads it
  lazily), `translations` (builds `virtual:translations`, see "Scenario languages")
  and `license-notices`. The last lists every npm
  package in the bundle: the name, version and license go into the bundle
  through `virtual:bundled-packages` (typed in `types/bundled-packages.d.ts`),
  so the About dialog shows the list at once; the license texts go to
  `dist/licenses.json`, which the dialog fetches when a row first opens. The
  dev server lists none. A new bundled dependency needs no license edit.
- `vite.config.ts` is checked by `tsconfig.node.json`, with `@types/node`. That
  stays out of `tsconfig.json`: Node's types would leak into browser code
  (`setTimeout` would return `Timeout`). `glyph-usage.ts` is checked by
  `tsconfig.node.json` too, for the same reason: importing `node:fs` or
  `node:process` anywhere in `tsconfig.json`'s program would pull Node's
  global augmentations into every browser module in it.

**Why we moved.** The app used to have no manifest and no build, so it opened
off a static server with nothing installed. Only the maintainer and CI run it
locally, so zero install is no longer valued, and the rule had costs: each
library needed a hand-written fetch, a SHA pin, a type shim and a license row;
no styling or UI library could be adopted. Do not restore the old rule. The
plan is in `context/changes/web-framework-migration/` (`frame.md`, `plan.md`).

## Out-of-bundle runtime assets

The book's own sources stay out of the bundle, at `../repo/` relative to the
page. The deploy copies them to `repo/` at the site root.

- The About dialog reads `../LICENSE` from the site root.
- Dev: `out-of-bundle-assets` serves `/web/repo/*` from the repository root.
  Tier 2: `tests/driver/static-server.ts` does the same and serves `/web/app/`
  from `web/dist/`.
- Anything else the browser fetches by URL must be copied by
  `.github/workflows/publish-docs.yaml`, and so must a new top-level directory
  that the book reads.

## Lint and format

Biome, a pinned devDependency. Run from `web/`: `npm run lint` checks,
`npx biome check --write .` applies safe fixes.

- Running from the repository root fails: Biome 2.x treats the invocation
  directory as an implicit root and refuses a nested config. CI uses
  `working-directory: web`.
- Formatting settings live in @web/biome.json. Indent style is explicit there —
  Biome defaults to tabs, which the root lint rules reject.
- Two recommended rules are off, both firing on correct code here:
  `suspicious/noAssignInExpressions` (the `while ((m = re.exec(s)))` loop in
  `shared/build-plan.ts`) and `suspicious/useIterableCallbackReturn` (concise
  arrow bodies in `forEach`).
- CSS and HTML are out of scope deliberately.

## Running locally

@web/serve.sh — its header comment holds the URL, the prerequisites and the
usage. It runs `npm ci` when `node_modules/` is missing, then `npm run dev`.

- Serve it from a secure context: https or `localhost`. On plain http
  (a LAN IP) `crypto.subtle` is missing and the draft hashing in
  `shared/local-drafts.ts` throws.

The deploy builds, copies `web/dist/` to `site/builder/` (served at `/builder/`),
`web/LICENSE` to the site root and the book's sources to `repo/`, in
`.github/workflows/publish-docs.yaml`.

## Versions

npm libraries are pinned by `web/package.json` and `web/package-lock.json`;
bump one with `npm install <pkg>@<version>`.

## Editor library — CodeMirror 6

`@codemirror/{state,view,language,commands,search,autocomplete,lint}` and
`@codemirror/legacy-modes` (npm), plus `@lezer/highlight` for the token tags.
Typst is `components/editor/typst-mode.ts`, an old `.tex` draft the `stex`
mode, both through `StreamLanguage`. The editor is
`components/editor/Editor.tsx`: one `EditorView`, made when the component
mounts and held in a ref.

- The rest of the app reaches it only through `modules/editor-api.ts`:
  `getEditor()` / `requireEditor()` return an `EditorApi` (`getText`,
  `setText`, `focus`, `revealLine`, `replaceRange`, `insertBlock`, `undo`, `markError`
  and the cursor and line reads). Never
  import `@codemirror/*` outside `components/editor/` and `modules/shortcuts.ts`.
- Tier 2 reads it through `window.__editor` (an `EditorProbe`: the same API plus
  cursor, selection and line reads) and `tests/helpers/editor.ts`. A test never
  touches `.cm-*` markup to read the text: CodeMirror draws only the lines in
  view.
- Look: `components/editor/theme.ts` reads only custom properties: `--syntax-*`,
  `--selection`, `--gutter-ink`, `--line-flash` and the app tokens, so the
  `data-theme` attribute restyles the editor. A new colour goes in
  `styles/tokens.css`. The `Compartment` swaps the whole `editorTheme(dark)`.
  Its two values differ only in the `{dark}` flag, which CodeMirror's `&dark`
  base rules need, and the `cm-github-*` class, which tier 2 reads.
- Keys: `shared/keymap.ts` stays the one table, which the Help dialog also
  reads. `modules/shortcuts.ts` maps each editor row to a command and
  `toEditorKey()` spells its key for CodeMirror. Do not add a binding in
  `Editor.tsx` that the table lacks. The editor takes no `defaultKeymap`: it
  binds Ctrl-Enter to a blank line, which would swallow the build key.
- Aids: `closeBrackets`, `bracketMatching`, `highlightActiveLine` (and its
  gutter twin) and `highlightSelectionMatches`, each restyled on a token in
  `theme.ts`. `closeBrackets` pairs only `{`, `[` and `(`, set through each
  mode's language data. Never add quotes or `$`: an apostrophe and a lone `$`
  are common in prose. No `closeBracketsKeymap`: Backspace would need a Help
  row.
- Suggestions: `components/editor/completions.ts` hands the ranked lists from
  `shared/glyph-completion.ts` and `shared/image-completion.ts` to
  `@codemirror/autocomplete`. Keep `filter: false`: the order is `shared/`'s.
  `interactionDelay` stays 0, or Enter pressed within 75 ms of the list opening
  inserts a newline instead of picking.
- Problems: `components/editor/diagnostics.ts` shows the findings of
  `shared/book-lint.ts` (the `.typ` rules of `lint-files.yaml`: change both
  together), `shared/scenario-check.ts` (contradictions, warnings only) and
  `shared/map-check.ts` (a `#map` with no file, and the name that was meant; when
  a book map gets a new name, add the old one to `RENAMED_MAPS` there) beside the failed build's error. CodeMirror keeps one list of diagnostics, so
  only that file calls `setDiagnostics`.
- Docs: https://codemirror.net/docs/

## PDF viewer — pdf.js

`pdfjs-dist` (npm, version in `package.json`). `app/pdf/pdfjs.ts` is the
only module that loads it, by lazy `import("pdfjs-dist")`, so a session that
never shows a PDF never fetches it. The worker comes from
`pdfjs-dist/build/pdf.worker.min.mjs?url` (a Vite asset).

- A `PDFDocumentProxy` has no `destroy()`. Destroy the loading task instead.
- The pane's documents share one pdf.js worker (`warmPdfJs()`): starting one takes
  longer than drawing a page. The PNG export has its own, so it does not hold up a build.
- `renderPages()` in `pdf/view.ts` draws the pages in view first. The text
  for the change marks is read meanwhile, and marks and pages show together.
  When no change is in view, it scrolls to the nearest one first
  (`scrollEased()`), and the marks show on arrival.
  Never put other work between the compile and that moment: the reader waits for it.
- Fonts, CMaps and WASM decoders are not shipped. Typst embeds its fonts, so
  the book's PDFs do not need them.

## Map editor — an embedded site

"Draw a map" shows the community map editor (an Angular app in its own
repository, github.com/zedero/homm3boardgame) in an iframe.
`shared/map-editor.ts` checks its messages, `modules/map-editor.ts` drives the
frame and `components/MapEditorDialog.tsx` draws it. The other end is
`libs/map-editor/domain/embed/` in that repository, active only with
`?embed=<origin>` in an iframe: change the protocol on both sides together.

- `mapEditorBase()` picks the address: `VITE_MAP_EDITOR_URL`, else the hosted
  site, `MAP_EDITOR_URL` in `modules/upload-panel.ts`: for now the fork
  github.com/qwrtln/homm3boardgame, not the original. To work on both sides,
  run the editor with
  `npx nx serve --no-cloud --port 4200 '--headers.Access-Control-Allow-Origin=*'`
  and the builder with `VITE_MAP_EDITOR_URL=http://localhost:4200/ web/serve.sh`.
- Never add `allow-same-origin` to the iframe's `sandbox`. The editor is
  another party's site and loads a third-party script, and this app's
  `localStorage` holds the GitHub token: a copy hosted on this origin could read
  it. The frame's origin is therefore opaque: its host must
  send `Access-Control-Allow-Origin: *`, and a message is trusted by its
  `event.source`, not its `event.origin`.

## Zip files — client-zip and `shared/zip-read.ts`

`client-zip` (npm) writes zips. Only the PNG export and the project download
load it, by lazy `import("client-zip")` in `app/modules/build.ts`, so a session
with neither never fetches the chunk. It cannot read: `shared/zip-read.ts` does,
on the browser's own `DecompressionStream`.

Download > Project (.zip) and "Open a project file" on the welcome screen carry
a scenario between browsers with no sign-in. `shared/project-file.ts` holds the
format: the source and its uploads at their repository paths. Uploads go to
`assets/images/`, `art/`, `maps/` and `map-files/`; `shared/github-contrib.ts`
lists the same folders when it resumes a draft.

- An opened zip is untrusted, and its files can end up in a pull request. Every
  check on it stays in those two modules.
- The project row needs no PDF. Never disable `#download` while a build fails:
  that is when a contributor wants the source out.
