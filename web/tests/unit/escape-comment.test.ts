import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeTypst } from "../../shared/scenario-wizard.ts";

// Typst reads */ as the end of a comment and stops the build.
test("no */ is left as typed", () => {
  for (const text of ["and/*or*/", "*bold*/", "gold*/silver*", "a**/b"]) {
    assert.doesNotMatch(escapeTypst(text, "keep-markup"), /\*\//, text);
  }
});
