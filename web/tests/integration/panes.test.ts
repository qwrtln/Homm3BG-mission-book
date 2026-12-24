// Tier 2. The divider between the source and PDF panes: dragging it, the
// keyboard, double-click to reset, the split surviving a reload, and the
// divider hiding once the panes stack.

import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures.ts";

const DRAFT_PATH = "draft-scenarios/clash/panes_probe.typ";

/**
 * Opens the workspace on a local autosave, through its address, so a reload
 * lands back in the workspace rather than on the welcome screen.
 *
 * @param page
 */
async function openWorkspace(page: Page): Promise<void> {
  await page.evaluate((path) => {
    localStorage.setItem(`wasm-scenario-builder:draft:${path}`, "% panes probe\n");
  }, DRAFT_PATH);
  await page.goto("/web/app/#/drafts/clash/panes_probe");
  await page.reload();
  await expect(page.locator("#workspace")).toBeVisible();
}

/**
 * @param page
 * @param selector
 */
async function width(page: Page, selector: string): Promise<number> {
  const box = await page.locator(selector).boundingBox();
  if (box === null) throw new Error(`${selector} is not rendered`);
  return box.width;
}

test("dragging the divider resizes the panes, and the split survives a reload", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  const sourceBefore = await width(page, "#editor-pane");
  const pdfBefore = await width(page, "#pdf-pane");

  const box = (await page.locator("#pane-divider").boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150, y, { steps: 5 });
  await page.mouse.up();

  const sourceAfter = await width(page, "#editor-pane");
  expect(sourceAfter).toBeCloseTo(sourceBefore + 150, -1);
  expect(await width(page, "#pdf-pane")).toBeCloseTo(pdfBefore - 150, -1);

  await page.reload();
  await expect(page.locator("#workspace")).toBeVisible();
  expect(await width(page, "#editor-pane")).toBeCloseTo(sourceAfter, 0);
  expect(errors).toEqual([]);
});

test("the divider: Home, double-click and ArrowLeft, and hidden once the panes stack", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  await test.step("Home stops at the source pane's minimum width, and double-click resets to half", async () => {
    const divider = page.locator("#pane-divider");
    const even = await width(page, "#editor-pane");

    await divider.focus();
    await page.keyboard.press("Home");
    const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(await width(page, "#editor-pane")).toBeCloseTo(20 * rem, 0);

    await divider.dblclick();
    await expect(divider).toHaveAttribute("aria-valuenow", "50");
    expect(await width(page, "#editor-pane")).toBeCloseTo(even, 0);
  });

  await test.step("ArrowLeft on the focused divider shrinks the source pane", async () => {
    const divider = page.locator("#pane-divider");
    await expect(divider).toHaveAttribute("role", "separator");
    await expect(divider).toHaveAttribute("aria-orientation", "vertical");
    await expect(divider).toHaveAttribute("aria-valuenow", "50");
    const before = await width(page, "#editor-pane");

    await divider.focus();
    await page.keyboard.press("ArrowLeft");

    await expect(divider).toHaveAttribute("aria-valuenow", "48");
    expect(await width(page, "#editor-pane")).toBeLessThan(before);
  });

  await test.step("below 850px the panes stack and the divider hides", async () => {
    await page.setViewportSize({ width: 800, height: 900 });
    await expect(page.locator("#pane-divider")).toBeHidden();
  });

  expect(errors, "the page reported errors").toEqual([]);
});
