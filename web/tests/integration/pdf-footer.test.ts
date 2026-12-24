// Tier 2. The footer bar under both panes: the status on the left, the shown
// PDF's page count and zoom on the right.

import type { Page } from "@playwright/test";
import { BUILT_STATUS, expect, openScenarioList, test } from "./fixtures.ts";
import { compileBlankPages, holdCompiles, stopOpeningBuild } from "./workspace.ts";

const SCENARIO_NAME = "tier two probe";

/**
 * Picks the first offered scenario, names it, and opens the editor.
 *
 * @param status what the status bar says once the opening build has started or ended
 */
async function openFirstScenario(page: Page, status: RegExp = BUILT_STATUS): Promise<void> {
  const results = await openScenarioList(page);
  await results.first().click();
  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(status);
}

async function box(page: Page, selector: string): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await page.locator(selector).boundingBox();
  if (found === null) throw new Error(`${selector} is not rendered`);
  return found;
}

const PAGES = "#pdf-body canvas.pdf-page";

/**
 * The first page's drawn width, read in one step inside the page. A zoom
 * swaps in new canvases, so a locator can find a canvas that is gone by the
 * time it measures it; 0 while no page is drawn.
 *
 */
function firstPageWidth(page: Page): Promise<number> {
  return page.evaluate(
    (selector: string) => document.querySelector(selector)?.getBoundingClientRect().width ?? 0,
    PAGES,
  );
}

test("the footer counts the pages, resets the zoom and spans both panes, stacked or not", async ({ app }) => {
  const { page, errors } = app;
  await openFirstScenario(page);
  await test.step("the footer counts every page of the build", async () => {
    await expect(page.locator(PAGES)).toHaveCount(3);
    await expect(page.locator("#pdf-page-count")).toHaveText("3 pages");
  });

  await test.step("the zoom level reads Fit at the default zoom, and clicking it returns there", async () => {
    await expect(page.locator(PAGES)).toHaveCount(3);

    const level = page.locator("#pdf-zoom-level");
    await expect(level).toHaveText("Fit");
    const fitWidth = await firstPageWidth(page);
    expect(fitWidth).toBeGreaterThan(0);

    await page.locator("#pdf-zoom-in").click();
    await expect(level).toHaveText("125%");
    await level.click();
    await expect(level).toHaveText("Fit");
    await expect.poll(() => firstPageWidth(page)).toBeCloseTo(fitWidth, 0);
  });

  await test.step("the footer spans both panes, and both panes end on its top edge", async () => {
    await expect(page.locator(PAGES)).toHaveCount(3);

    const footer = await box(page, "#status-bar");
    const source = await box(page, "#editor-pane");
    const pdf = await box(page, "#pdf-pane");
    expect(source.y + source.height).toBeCloseTo(footer.y, 0);
    expect(pdf.y + pdf.height).toBeCloseTo(footer.y, 0);
    expect(footer.x).toBeLessThanOrEqual(source.x);
    expect(footer.x + footer.width).toBeGreaterThanOrEqual(pdf.x + pdf.width);

    // The zoom sits in the footer's right end.
    const zoomIn = await box(page, "#pdf-zoom-in");
    expect(zoomIn.y).toBeGreaterThanOrEqual(footer.y);
    expect(zoomIn.x + zoomIn.width).toBeGreaterThan(footer.x + footer.width / 2);
  });

  await test.step("stacked under 850px, the footer stays below both panes", async () => {
    await page.setViewportSize({ width: 800, height: 900 });
    await expect(page.locator(PAGES)).toHaveCount(3);

    const footer = await box(page, "#status-bar");
    const main = await box(page, "#workspace-main");
    const pdf = await box(page, "#pdf-pane");
    expect(pdf.y).toBeGreaterThan((await box(page, "#editor-pane")).y);
    expect(main.y + main.height).toBeCloseTo(footer.y, 0);
    // Layout rounds to fractions of a pixel: 900.001 is still the viewport's bottom edge.
    expect(footer.y + footer.height).toBeLessThan(900.5);
    await expect(page.locator("#pdf-zoom-in")).toBeInViewport();
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("a one-page PDF is counted as one page", async ({ app }) => {
  const { page } = app;
  await compileBlankPages(page, 1);
  await openFirstScenario(page, /^Built 1 page/);

  await expect(page.locator(PAGES)).toHaveCount(1);
  await expect(page.locator("#pdf-page-count")).toHaveText("1 page");
});

test("with no PDF shown, the footer holds no page count or zoom", async ({ app }) => {
  const { page } = app;
  const release = await holdCompiles(page);
  await openFirstScenario(page, /^Compiling…$/);
  await stopOpeningBuild(page, release);

  await expect(page.locator("#pdf-empty")).toBeVisible();
  await expect(page.locator("#status-bar")).toBeVisible();
  await expect(page.locator("#pdf-controls")).toBeHidden();
});
