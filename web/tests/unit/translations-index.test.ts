import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { isComplete, translatedScenarios } from "../../translations-index.ts";
import { repoRoot } from "../helpers/repo.ts";

const HEADER = '# A comment.\n#, fuzzy\nmsgid ""\nmsgstr ""\n"Language: pl\\n"\n';
const po = (...entries: string[]): string => [HEADER, ...entries].join("\n");

test("a file with every string translated is complete, whatever its header says", () => {
  assert.ok(isComplete(po()));
  assert.ok(isComplete(po('#: a.typ:1\n#, no-wrap\nmsgid "One"\nmsgstr "Jeden"\n')));
  // A string over several lines starts with an empty one.
  assert.ok(isComplete(po('msgid ""\n"Two "\n"lines"\nmsgstr ""\n"Dwie "\n"linie"\n')));
});

test("an untranslated or fuzzy string makes it incomplete", () => {
  assert.ok(!isComplete(po('msgid "One"\nmsgstr ""\n')));
  assert.ok(!isComplete(po('msgid ""\n"Two "\n"lines"\nmsgstr ""\n')));
  assert.ok(!isComplete(po('#, fuzzy, no-wrap\nmsgid "One"\nmsgstr "Jeden"\n')));
});

test("obsolete entries are ignored", () => {
  assert.ok(isComplete(po('#, fuzzy\n#~ msgid "Old"\n#~ msgstr ""\n')));
});

test("every plural form needs its translation", () => {
  const plural = (last: string) => `msgid "Card"\nmsgid_plural "Cards"\nmsgstr[0] "Karta"\nmsgstr[1] "${last}"\n`;
  assert.ok(isComplete(po(plural("Karty"))));
  assert.ok(!isComplete(po(plural(""))));
});

test("lists scenarios of the repository, by their English paths", () => {
  const translations = translatedScenarios(repoRoot);
  assert.deepEqual(Object.keys(translations).sort(), ["cs", "de", "fr", "pl", "ru"]);
  assert.ok(Object.values(translations).some((paths) => paths.length > 0));
  for (const path of Object.values(translations).flat()) {
    assert.match(path, /^(clash|coops|campaigns)\/[^/]+\.typ$/);
    assert.ok(existsSync(join(repoRoot, path)), path);
  }
});
