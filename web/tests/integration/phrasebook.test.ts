// Tier 2. The phrasebook: opened from the menu and by F2, searched, filtered,
// and writing its wording at the editor's cursor.

import type { Page } from "@playwright/test";

import { editorBox, editorCursor, editorText, setEditorText } from "../helpers/editor.ts";
import { BUILT_STATUS, chooseFromMenu, expect, test } from "./fixtures.ts";

async function openWorkspace(page: Page): Promise<void> {
  await page.locator("#scratch-clash").click();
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
  const results = dialog.getByRole("listbox").getByRole("option");

  await test.step("the menu opens it, with the search box focused and a hint", async () => {
    await setEditorText(page, "== Timed Events\n\n  - Old rule.\n  ");
    await cursorTo(page, 3);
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
    await dialog.getByLabel("Section").selectOption("Timed Events");
    await expect(results.first()).toContainText("Remove all Black Cubes");
    await search.press("Enter");
    await expect(dialog).toBeHidden();
    // The dialog writes once it has closed, so wait for the text.
    await expect
      .poll(() => editorText(page))
      .toMatch(/^== Timed Events\n\n {2}- Old rule\.\n {2}- Remove all Black Cubes[^\n]*$/);
    await expect(editorBox(page)).toBeFocused();
    expect((await editorCursor(page)).line).toBe(3);
  });

  await test.step("F2 opens it; arrows move, a used line gets a new one, and undo takes it back", async () => {
    await setEditorText(page, "  - Old rule.");
    await editorBox(page).click();
    await cursorTo(page, 0);
    await page.keyboard.press("F2");
    await expect(search).toBeFocused();
    await search.fill("black cubes");
    await dialog.getByLabel("Section").selectOption("");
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
