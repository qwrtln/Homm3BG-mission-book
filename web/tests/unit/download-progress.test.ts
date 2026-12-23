import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "node:test";

import { downloadPhase, WASM_BYTES } from "../../shared/download-progress.ts";

test("the compiler's size is the package's", () => {
  const wasm = new URL(
    "../../node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm",
    import.meta.url,
  );
  assert.equal(WASM_BYTES, statSync(wasm).size);
});

test("names the compiler first, then the book's files, then nothing", () => {
  assert.equal(downloadPhase(null), null);
  assert.equal(downloadPhase({ compiler: 45, done: 1, total: 9 }), "Downloading the compiler, 45%…");
  assert.equal(downloadPhase({ compiler: 100, done: 1, total: 9 }), "Downloading the book, 1 of 9 files…");
  assert.equal(downloadPhase({ compiler: 100, done: 9, total: 9 }), null);
});
