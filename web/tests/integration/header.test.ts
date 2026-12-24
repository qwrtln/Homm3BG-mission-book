// Tier 2. Which header buttons keep their labels as the window narrows. Build,
// Maps & images and Sign in keep theirs down to 861px; Download goes
// icon-only first, below 1024px. From 860px down every label collapses, and
// each stays the button's accessible name.

import type { Page } from "@playwright/test";

import { BUILT_STATUS, expect, test } from "./fixtures.ts";

// A name near the longest the welcome form accepts (maxlength="60").
const LONG_NAME = "The Unbearably Long Siege of the Crimson Citadel at Dawn";

/** Header buttons whose label can collapse, and the name each keeps. */
const LABELLED = {
  "upload-open": "Maps & images",
  build: "Build PDF",
  download: "Download",
  "github-signin": "Sign in to save",
};

/**
 * Opens a new scenario under the longest name the form allows, so the title
 * competes with the buttons for the header's width.
 *
 * @param page
 */
async function openLongScenario(page: Page): Promise<void> {
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill(LONG_NAME);
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#github-signin")).toHaveAccessibleName("Sign in to save");
}

/**
 * Whether a button's label is drawn, or collapsed to the 1px visually hidden
 * box that keeps it as the accessible name.
 *
 * @param page
 * @param id
 */
async function labelShown(page: Page, id: string): Promise<boolean> {
  const box = await page.locator(`#${id} .label`).boundingBox();
  return box !== null && box.width > 1;
}

/**
 * The header on one row: every visible button shares one vertical span, so
 * nothing wrapped to a second row and no label broke onto a second line.
 *
 * @param page
 */
async function expectOneRow(page: Page): Promise<void> {
  const boxes = await page
    .locator("header button:visible")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect()).map((r) => ({ top: r.top, bottom: r.bottom })),
    );
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(Math.abs(box.top - boxes[0].top)).toBeLessThanOrEqual(1);
    expect(Math.abs(box.bottom - boxes[0].bottom)).toBeLessThanOrEqual(1);
  }
}

test("the labels collapse and the title gives way as the window narrows", async ({ app }) => {
  const { page } = app;
  await page.setViewportSize({ width: 1024, height: 800 });
  await openLongScenario(page);

  await test.step("at 1024px every label shows, with Build and Download first", async () => {
    for (const id of Object.keys(LABELLED)) {
      expect(await labelShown(page, id), `#${id} label`).toBe(true);
    }
    const left = async (id: string) => (await page.locator(`#${id}`).boundingBox())!.x;
    expect(await left("build")).toBeLessThan(await left("download"));
    expect(await left("download")).toBeLessThan(await left("upload-open"));
  });

  for (const width of [900, 861]) {
    await test.step(`at ${width}px only Download is icon-only, on one row`, async () => {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => labelShown(page, "download"), "#download label").toBe(false);
      for (const id of ["upload-open", "build", "github-signin"]) {
        expect(await labelShown(page, id), `#${id} label`).toBe(true);
      }
      await expect(page.locator("#download")).toHaveAccessibleName("Download");

      await expectOneRow(page);
      // The title gives way: it ellipsises rather than pushing the buttons.
      const title = page.locator("#scenario-title");
      expect(await title.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
    });
  }

  await test.step("at 800px every label collapses, and each stays the accessible name", async () => {
    await page.setViewportSize({ width: 800, height: 800 });
    for (const [id, name] of Object.entries(LABELLED)) {
      await expect.poll(() => labelShown(page, id), `#${id} label`).toBe(false);
      await expect(page.locator(`#${id}`)).toHaveAccessibleName(name);
    }
    await expectOneRow(page);
  });

  await test.step("the header keeps the name, category and Maps & images, and the menu has no copy of it", async () => {
    for (const id of ["scenario-title", "scenario-category", "upload-open"]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await page.locator("#header-menu-toggle").click();
    await expect(page.locator("#header-menu")).toBeVisible();
    await expect(page.locator("#upload-open-menu")).toBeHidden();
    await expect(page.locator("#github-open-pr-menu")).toHaveCount(0);
  });
});

test("the download menu: arrow keys move between its rows, Escape closes it and returns focus", async ({ app }) => {
  const { page } = app;
  await openLongScenario(page);
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);

  await page.locator("#download").click();
  await expect(page.locator("#download-pdf")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#download-png")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#download-project")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#download-pdf")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#download-project")).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(page.locator("#download-menu")).toBeHidden();
  await expect(page.locator("#download")).toBeFocused();
});
