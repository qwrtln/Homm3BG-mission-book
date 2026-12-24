import assert from "node:assert/strict";
import { test } from "node:test";

import {
  LANGUAGE_CODES,
  parseTranslatedPath,
  scenarioLanguage,
  translatedPath,
  withScenarioLanguage,
} from "../../shared/languages.ts";

const ENGLISH = '#import "/lib/book.typ": *\n\n#scenario(title: [X])\n';
const POLISH = '#import "/lib/book.typ": *\n\n#set text(lang: "pl")\n\n#scenario(title: [X])\n';

test("the marker names the language; none, or an unknown one, is English", () => {
  assert.equal(scenarioLanguage(ENGLISH), "en");
  assert.equal(scenarioLanguage(POLISH), "pl");
  assert.equal(scenarioLanguage('#set text(lang: "xx")'), "en");
});

test("a commented-out marker does not count", () => {
  assert.equal(scenarioLanguage('// #set text(lang: "pl")\n'), "en");
  assert.equal(scenarioLanguage('/*\n#set text(lang: "pl")\n*/\n'), "en");
});

test("sets, replaces and removes the marker", () => {
  assert.equal(withScenarioLanguage(ENGLISH, "pl"), POLISH);
  assert.equal(withScenarioLanguage(POLISH, "de"), POLISH.replace('"pl"', '"de"'));
  assert.equal(withScenarioLanguage(POLISH, "en"), ENGLISH);
  assert.equal(withScenarioLanguage(ENGLISH, "en"), ENGLISH);
});

test("a translated path and back, in every language", () => {
  assert.equal(translatedPath("clash/x.typ", "pl"), "clash/translated/pl/x.typ");
  assert.equal(translatedPath("clash/x.typ", "en"), "clash/x.typ");
  for (const language of LANGUAGE_CODES) {
    const path = "draft-scenarios/clash/x.typ";
    assert.deepEqual(parseTranslatedPath(translatedPath(path, language)), { path, language });
  }
  assert.deepEqual(parseTranslatedPath("clash/translated/xx/x.typ"), {
    path: "clash/translated/xx/x.typ",
    language: "en",
  });
});
