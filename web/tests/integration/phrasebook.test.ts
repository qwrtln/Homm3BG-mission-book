// Tier 2. The phrasebook: opened from the menu and by F2, searched, filtered,
// and writing its wording at the editor's cursor.

import type { Page } from "@playwright/test";

import { unitsLabel } from "../../shared/phrasebook.ts";
import { SCENARIO_TEXT } from "../../shared/scenario-text/index.ts";
import { editorBox, editorCursor, editorText, flashedLines, setEditorText } from "../helpers/editor.ts";
import { BUILT_STATUS, chooseFromMenu, expect, test } from "./fixtures.ts";

async function openWorkspace(page: Page, category = "clash"): Promise<void> {
  await page.locator(`#scratch-${category}`).click();
  await page.locator("#scenario-name").fill("phrasebook probe");
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
}

const cursorTo = (page: Page, line: number): Promise<void> =>
  page.evaluate((at) => window.__editor?.setSelection({ line: at, ch: 0 }), line);

test("search, filter and insert, from the menu and by key", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  const search = dialog.locator("#phrasebook-search");
  const results = dialog.getByRole("listbox", { name: "Results" }).getByRole("option");

  await test.step("the menu opens it, with the search box focused and a hint", async () => {
    await setEditorText(page, "Intro.\n\n== Timed Events\n\n  - Old rule.\n\n== Additional Rules\n\n- ...\n");
    await cursorTo(page, 0);
    await chooseFromMenu(page, "phrasebook-open");
    await expect(search).toBeFocused();
    await expect(results).toHaveCount(0);
    await expect(dialog.getByRole("status")).toContainText("obelisk");
  });

  await test.step("a search with no match says what to try", async () => {
    await search.fill("zzzz");
    await expect(dialog.getByRole("status")).toContainText("No rule matches");
  });

  await test.step("words and a section narrow the results, and Enter inserts on an empty line", async () => {
    await search.fill("remove black cubes every tile");
    const section = dialog.locator("#phrasebook-section");
    const list = dialog.getByRole("listbox", { name: "Section" });
    await section.press("ArrowDown");
    await expect(list).toBeVisible();
    // Escape closes the list and not the dialog.
    await section.press("Escape");
    await expect(list).toBeHidden();
    await expect(dialog).toBeVisible();
    await section.press("t");
    await section.press("Enter");
    await expect(section).toHaveText("Timed Events");
    await expect(results.first()).toContainText("Remove all Black Cubes");
    await expect(results.first()).toContainText("Add to Timed Events");
    await search.press("Enter");
    await expect(dialog).toBeHidden();
    // The dialog writes once it has closed, so wait for the text.
    await expect
      .poll(() => editorText(page))
      .toMatch(/^Intro\.\n\n== Timed Events\n\n {2}- Old rule\.\n {2}- Remove all Black Cubes[^\n]*\n\n== Additional/);
    await expect(editorBox(page)).toBeFocused();
    expect((await editorCursor(page)).line).toBe(5);
    expect(await flashedLines(page)).toEqual([6]);
  });

  await test.step("the notice says where it went, and its button takes it back", async () => {
    const toast = page.locator("#toast");
    await expect(toast).toContainText("Added to Timed Events.");
    await toast.getByRole("button", { name: "Undo" }).click();
    expect(await editorText(page)).not.toContain("Black Cubes");
    await expect(toast).toBeHidden();
    await expect(editorBox(page)).toBeFocused();
  });

  await test.step("it opens on the cursor's section, one click from all of them", async () => {
    await cursorTo(page, 8);
    await page.keyboard.press("F2");
    const section = dialog.locator("#phrasebook-section");
    await expect(section).toHaveText("Additional Rules");
    await dialog.getByRole("button", { name: "Search all sections" }).click();
    await expect(section).toHaveText("All sections");
    await expect(search).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  await test.step("F2 opens it; arrows move, a used line gets a new one, and undo takes it back", async () => {
    await setEditorText(page, "  - Old rule.");
    await editorBox(page).click();
    await cursorTo(page, 0);
    await page.keyboard.press("F2");
    await expect(search).toBeFocused();
    await search.fill("black cubes");
    // No section to go to: the cursor's line decides, and the row says so.
    await expect(results.first()).toContainText("Insert at line 2");
    await expect(results.nth(1)).toBeVisible();
    await search.press("ArrowDown");
    await expect(results.nth(1)).toHaveAttribute("aria-selected", "true");
    await search.press("ArrowUp");
    await search.press("ArrowUp");
    await expect(results.last()).toHaveAttribute("aria-selected", "true");
    await results.first().click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => editorText(page)).toMatch(/^ {2}- Old rule\.\n {2}- /);
    await page.evaluate(() => window.__editor?.undo());
    expect(await editorText(page)).toBe("  - Old rule.");
  });

  await test.step("a long list is capped, and the dialog fits a phone", async () => {
    await page.setViewportSize({ width: 360, height: 700 });
    await page.keyboard.press("F2");
    await search.fill("a");
    await expect(results).toHaveCount(30);
    await expect(dialog.getByRole("status")).toContainText("more match");
    const box = await dialog.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 360).toBe(true);
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  });

  expect(errors, "the page reported errors").toEqual([]);
});

const POLISH_UNITS_LABEL = SCENARIO_TEXT.pl.labels.startingUnits;

/**
 * Stands in for the translated copies, which are generated and absent from a
 * fresh checkout. A heading `headings` does not name gets a "PL " prefix, and
 * the Starting Units label is the real Polish one.
 */
async function stubPolish(page: Page, headings: Record<string, string> = {}): Promise<void> {
  await page.route("**/repo/**/translated/pl/**", async (route) => {
    const english = await (await fetch(route.request().url().replace("translated/pl/", ""))).text();
    const body = english
      .replace(/^( *== )(.*)$/gm, (_, sign, heading) => sign + (headings[heading] ?? `PL ${heading}`))
      .replace(/^( *- )/gm, "$1Polska zasada. ")
      .replaceAll(SCENARIO_TEXT.en.labels.startingUnits, POLISH_UNITS_LABEL);
    await route.fulfill({ contentType: "text/plain; charset=utf-8", body });
  });
}

test("a Polish scenario gets Polish wording only, and an English one English again", async ({ app }) => {
  const { page } = app;
  await stubPolish(page);
  await openWorkspace(page);
  const english = await editorText(page);
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  const search = dialog.locator("#phrasebook-search");
  const results = dialog.getByRole("listbox", { name: "Results" }).getByRole("option");

  await setEditorText(page, english.replace("#scenario(", '#set text(lang: "pl")\n\n#scenario('));
  await chooseFromMenu(page, "phrasebook-open");
  await search.fill("polska obelisk");
  await expect(results.first()).toContainText("Polska zasada.");
  await dialog.locator("#phrasebook-section").click();
  const sections = await dialog.getByRole("listbox", { name: "Section" }).getByRole("option").allTextContents();
  expect(sections.length).toBeGreaterThan(1);
  const units = unitsLabel(POLISH_UNITS_LABEL);
  expect(sections).toContain(units);
  expect(sections.slice(1).every((name) => name.startsWith("PL ") || name === units)).toBe(true);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await setEditorText(page, english);
  await chooseFromMenu(page, "phrasebook-open");
  await expect(search).toHaveValue("");
  await search.fill("obelisk");
  await expect(results.first()).toBeVisible();
  await expect(results.filter({ hasText: "Polska zasada." })).toHaveCount(0);
});

test("on the Starting Units list, the editor's phrasebook writes into it", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  await setEditorText(page, "== Player Setup\n\n  *Starting Units:*\n  - Old Unit\n\n  *Town Buildings:* None\n");
  await cursorTo(page, 3);
  await chooseFromMenu(page, "phrasebook-open");
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  await expect(dialog.locator("#phrasebook-section")).toHaveText("Starting Units");
  await dialog.locator("#phrasebook-search").fill("few cheapest silver");
  const first = dialog.getByRole("listbox", { name: "Results" }).getByRole("option").first();
  await expect(first).toContainText("Add to Starting Units");
  await first.click();
  await expect
    .poll(() => editorText(page))
    .toContain('  - Old Unit\n  - A "Few" of the cheapest :silver: Units\n\n  *Town');
  expect(errors, "the page reported errors").toEqual([]);
});

for (const { mode, first, last } of [
  { mode: "clash", first: "Arcane Artillery", last: "Steadwick" },
  { mode: "coop", first: "Close to Enemies", last: "Steadwick" },
  { mode: "campaign", first: "Greek Gift", last: "Wandering Dragons" },
]) {
  test(`in the editor, a ${mode} scenario gets its own game mode's wording first`, async ({ app }) => {
    const { page, errors } = app;
    await openWorkspace(page, mode);
    await setEditorText(page, "== Victory Conditions\n\n...\n");
    await cursorTo(page, 2);
    await chooseFromMenu(page, "phrasebook-open");
    const dialog = page.getByRole("dialog", { name: "Phrasebook" });
    const results = dialog.getByRole("listbox", { name: "Results" }).getByRole("option");
    await expect(dialog.locator("#phrasebook-section")).toHaveText("Victory Conditions");
    await expect(results.first()).toContainText(first);
    await expect(results.last()).toContainText(last);
    expect(errors, "the page reported errors").toEqual([]);
  });
}

test("a .tex draft offers no phrasebook", async ({ app }) => {
  const { page } = app;
  await page.evaluate(() => {
    localStorage.setItem("wasm-scenario-builder:draft:draft-scenarios/clash/old_probe.tex", "old text\n");
  });
  await page.goto("/web/app/#/drafts/clash/old_probe");
  await page.reload();
  await expect(page.locator("#workspace")).toBeVisible();
  await page.locator("#latex-dialog").getByRole("button", { name: "OK" }).click();

  await page.keyboard.press("F2");
  await editorBox(page).click();
  await page.keyboard.press("F2");
  await expect(page.locator("#phrasebook-dialog")).toBeHidden();
  await page.locator("#header-menu-toggle").click();
  await expect(page.locator("#header-menu")).toBeVisible();
  await expect(page.locator("#phrasebook-open")).toHaveCount(0);
});

test("a Polish wizard opens the Polish section, and leaves a parked scenario alone", async ({ app }) => {
  const { page, errors } = app;
  // The book's own heading: the wizard's section is found by its name.
  await stubPolish(page, { "Additional Rules": "Dodatkowe Zasady" });
  await openWorkspace(page);
  const parked = await editorText(page);
  await page.locator("#back-to-welcome").click();
  await page.locator("#language-choice input[value='pl']").check();
  await page.locator("#start-wizard").click();
  await page.locator("#wizard-name").fill("Phrasebook Wizard");
  await page.locator("#wizard-category").getByLabel("Clash").check();
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-rounds button[data-value='12']").click();
  const rules = page.locator("#wizard-pane-rules");
  for (let i = 0; i < 12 && !(await rules.isVisible()); i++) await page.locator("#wizard-next").click();

  await page.locator("#wizard-rule-chips-phrasebook").click();
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  await expect(dialog.locator("#phrasebook-section")).toHaveText("Dodatkowe Zasady");
  // Only the list items carry the stub's Polish.
  const results = dialog.getByRole("listbox", { name: "Results" }).getByRole("option");
  await results.filter({ hasText: "Polska zasada." }).first().click();
  await expect(page.getByLabel("Rule 1", { exact: true })).toHaveValue(/Polska zasada\./);
  expect(await editorText(page)).toBe(parked);
  expect(errors, "the page reported errors").toEqual([]);
});
