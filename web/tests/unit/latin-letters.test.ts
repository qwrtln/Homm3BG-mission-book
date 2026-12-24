import assert from "node:assert/strict";
import { test } from "node:test";

import { toLatin } from "../../shared/latin-letters.ts";

test("writes the letters of the book's languages in ASCII, keeping the case", () => {
  assert.equal(toLatin("zażółć gęślą jaźń ŁÓDŹ"), "zazolc gesla jazn LODZ");
  assert.equal(toLatin("Příliš žluťoučký kůň Ďábel"), "Prilis zlutoucky kun Dabel");
  assert.equal(toLatin("Œuvre à côté, garçon"), "Oeuvre a cote, garcon");
  assert.equal(toLatin("Straße über Öl"), "Strasse uber Ol");
  assert.equal(toLatin("Щука, ёж и йод; Объявление"), "Shchuka, ezh i yod; Obyavlenie");
});

test("takes decomposed letters as composed ones", () => {
  assert.equal(toLatin("йё é".normalize("NFD")), "ye e");
});

test("leaves ASCII and other scripts as they are", () => {
  const ascii = Array.from({ length: 128 }, (_, code) => String.fromCharCode(code)).join("");
  assert.equal(toLatin(ascii), ascii);
  assert.equal(toLatin("龍"), "龍");
});
