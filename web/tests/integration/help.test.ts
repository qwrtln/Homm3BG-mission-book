// Tier 2. The Help dialog: the menu item and F1 both open it, listing every
// SHORTCUTS row from web/shared/keymap.ts with its Linux key labels, and
// closing it never closes a dialog underneath it.

import type { Locator, Page } from "@playwright/test";

import { keyLabel, SHORTCUTS } from "../../shared/keymap.ts";
import { editorBox } from "../helpers/editor.ts";
import { BUILT_STATUS, chooseFromMenu, expect, test } from "./fixtures.ts";

const SCENARIO_NAME = "help probe";

/**
 * Starts a blank Clash scenario, landing in the workspace.
 *
 * @param page
 */
async function openWorkspace(page: Page): Promise<void> {
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
}

/**
 * @param page
 * @returns the Help dialog
 */
function helpDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Help" });
}

test("F1 opens Help on the welcome screen, and over an open About dialog", async ({ app }) => {
  const { page, errors } = app;

  await test.step("F1 opens Help from the welcome screen", async () => {
    await page.keyboard.press("F1");
    await expect(helpDialog(page)).toBeVisible();
  });

  await test.step("F1 opens Help over an open About dialog, and closing Help leaves About open", async () => {
    await page.keyboard.press("Escape");
    await chooseFromMenu(page, "about-open");
    const about = page.getByRole("dialog", { name: "About the scenario builder" });
    await expect(about).toBeVisible();

    await page.keyboard.press("F1");
    const help = helpDialog(page);
    await expect(help).toBeVisible();

    await help.getByRole("button", { name: "Close" }).click();
    await expect(help).toBeHidden();
    await expect(about).toBeVisible();
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("F1 opens Help from inside the editor", async ({ app }) => {
  const { page } = app;
  await openWorkspace(page);
  await editorBox(page).click();

  await page.keyboard.press("F1");
  await expect(helpDialog(page)).toBeVisible();
});

test("Help from the menu: its text, every shortcut in order, and Close returns focus", async ({ app }) => {
  const { page, errors } = app;

  await test.step("Help says when the PDF rebuilds and where to switch that off", async () => {
    await chooseFromMenu(page, "help-open");
    await expect(helpDialog(page)).toContainText(
      "The PDF rebuilds as soon as you stop typing. Switch this off under More actions, Build as you type.",
    );
  });

  await test.step("the shortcuts table matches SHORTCUTS, in order, with Linux labels", async () => {
    await page.keyboard.press("Escape");
    await chooseFromMenu(page, "help-open");
    const dialog = helpDialog(page);
    await expect(dialog).toBeVisible();

    const rows = dialog.locator("tbody#help-shortcuts tr");
    await expect(rows).toHaveCount(SHORTCUTS.length);

    const ids = await rows.evaluateAll((trs) => trs.map((tr) => (tr as HTMLElement).dataset.shortcut));
    expect(ids).toEqual(SHORTCUTS.map((row) => row.id));

    for (const row of SHORTCUTS) {
      const tr = dialog.locator(`tr[data-shortcut="${row.id}"]`);
      const expectedLabels = row.keys.other.map((key) => keyLabel(key, false));
      const labels = await tr.locator("kbd").evaluateAll((kbds) => kbds.map((kbd) => kbd.textContent));
      expect(labels).toEqual(expectedLabels);
    }
  });

  await test.step("Help opens from the menu and closing returns focus to the menu toggle", async () => {
    await page.keyboard.press("Escape");
    await chooseFromMenu(page, "help-open");
    const dialog = helpDialog(page);
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("#header-menu-toggle")).toBeFocused();
  });

  expect(errors, "the page reported errors").toEqual([]);
});
