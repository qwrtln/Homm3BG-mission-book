// Tier 1 check that every license the About dialog offers is a file the
// deploy ships, and that the build lists the bundled npm packages' licenses.
//
// The dialog loads each static row's license from a src relative to the
// page, which the deploy serves as site/builder/. The integration server
// serves the whole repository, so a file left off the allow-list in
// publish-docs.yaml would pass tier 2 and 404 on the live site. Packages in
// the bundle need no row: vite.config.ts puts their list into the bundle and
// their license texts into licenses.json, and the dialog reads both.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import test from "node:test";

import { readRepoFile, repoRoot } from "../helpers/repo.ts";

/** Each static license row's src in components/licenses.ts, resolved to a path under web/. */
function licensePaths() {
  const source = readRepoFile("web/app/components/licenses.ts");
  const sources = [...source.matchAll(/\bsrc: "([^"]+)"/g)].map((match) => match[1]!);
  return sources.map((src) => posix.normalize(posix.join("app", src)));
}

test("the About dialog lists at least one static license per group", () => {
  assert.ok(licensePaths().length >= 1, "found fewer license rows than the dialog has");
});

for (const path of licensePaths()) {
  test(`${path} exists and the deploy ships it`, () => {
    assert.ok(!path.startsWith(".."), `${path} points outside web/`);
    assert.ok(existsSync(join(repoRoot, "web", path)), `web/${path} does not exist`);
    assert.ok(
      readRepoFile(".github/workflows/publish-docs.yaml").includes(`cp web/${path} site/${path}`),
      `publish-docs.yaml does not copy web/${path} into the site`,
    );
  });
}

test("the build emits the notices the About dialog reads", () => {
  const config = readRepoFile("web/vite.config.ts");
  assert.match(config, /const NOTICES_FILE = "licenses\.json"/);
  assert.match(config, /emitFile\(\{[^}]*fileName: NOTICES_FILE/s, "vite.config.ts does not emit the notices file");
  assert.match(config, /const PACKAGES_MODULE = "virtual:bundled-packages"/);
  const dialog = readRepoFile("web/app/components/AboutDialog.tsx");
  assert.match(dialog, /new URL\("licenses\.json"/);
  assert.match(dialog, /from "virtual:bundled-packages"/);
});
