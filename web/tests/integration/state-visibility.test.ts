// Tier 2. What the app says about its own state: the status bar flags a PDF
// the editor has moved on from, disabled buttons look unavailable in both
// themes, and the signed-out header says what signing in is for.

import type { Page } from "@playwright/test";
import { editorBox } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, openScenarioList, test } from "./fixtures.ts";
import { compileBlankPages, holdCompiles, stopOpeningBuild } from "./workspace.ts";

const SCENARIO_NAME = "tier two probe";
const STALE = "Source changed since last build. Press Ctrl+Enter to rebuild.";

/**
 * Picks the first offered scenario, names it, and opens the editor.
 *
 * @param status what the status bar says once the opening build ends
 */
async function openFirstScenario(page: Page, status: RegExp = BUILT_STATUS): Promise<void> {
  const results = await openScenarioList(page);
  await results.first().click();
  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(status);
}

/**
 * Types one character into the editor, the way a contributor does.
 */
async function editOnce(page: Page): Promise<void> {
  await editorBox(page).click();
  await page.keyboard.type("x");
}

test("an edit after a build flags the PDF stale until the next build, which downloads under the new name", async ({
  app,
}) => {
  const { page, errors } = app;
  await openFirstScenario(page);
  await test.step("an edit after a build flags the PDF stale, and the next build clears it", async () => {
    const status = page.locator("#status-text");

    await editOnce(page);
    await expect(status).toHaveText(STALE);
    // The PDF stays readable: flagged in words, never dimmed or covered.
    await expect(page.locator("#pdf-body canvas.pdf-page").first()).toBeVisible();

    await page.locator("#build").click();
    await expect(status).toHaveText(/^Built /);
  });

  await test.step("a renamed pick's build downloads under the new name", async () => {
    await page.locator("#download").click();
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#download-pdf").click()]);
    expect(download.suggestedFilename()).toBe("tier_two_probe.pdf");
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("Download → PNG saves one PNG, not a zip, for a one-page PDF", async ({ app }) => {
  const { page, errors } = app;
  await compileBlankPages(page, 1);
  await openFirstScenario(page, /^Built 1 page/);
  await expect(page.locator("#pdf-body canvas.pdf-page")).toHaveCount(1);

  await page.locator("#download").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#download-png").click()]);
  expect(download.suggestedFilename()).toMatch(/_1\.png$/);
  expect(download.suggestedFilename()).not.toMatch(/\.zip$/);

  expect(errors, "the page reported errors around the PNG export").toEqual([]);
});

test("an edit with no PDF shown says nothing about staleness", async ({ app }) => {
  const { page } = app;
  const release = await holdCompiles(page);
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await page.locator("#go").click();
  await stopOpeningBuild(page, release);
  await expect(page.locator("#pdf-empty")).toBeVisible();

  await editOnce(page);
  await expect(editorBox(page)).toContainText("x");
  await expect(page.locator("#status-text")).toHaveText("Build stopped.");
});

test("disabled primary buttons are grey, not green, in both themes", async ({ app }) => {
  const { page } = app;
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => document.documentElement.setAttribute("data-theme", value), theme);

    // Both carry index.html's own disabled attribute before a pick.
    for (const id of ["go", "build"]) {
      const button = page.locator(`#${id}`);
      await expect(button).toBeDisabled();
      const look = await button.evaluate((node) => {
        // Resolve each token to a colour the same way the button's own is.
        const probe = document.createElement("span");
        document.body.appendChild(probe);
        const resolve = (token: string) => {
          probe.style.color = `var(${token})`;
          return getComputedStyle(probe).color;
        };
        const tokens = { paper: resolve("--paper"), muted: resolve("--muted"), line: resolve("--line") };
        probe.remove();
        const style = getComputedStyle(node);
        return {
          tokens,
          background: style.backgroundColor,
          color: style.color,
          border: style.borderTopColor,
          opacity: style.opacity,
        };
      });
      expect(look.background, `#${id} background in ${theme}`).toBe(look.tokens.paper);
      expect(look.color, `#${id} text in ${theme}`).toBe(look.tokens.muted);
      expect(look.border, `#${id} border in ${theme}`).toBe(look.tokens.line);
      expect(look.opacity, `#${id} opacity in ${theme}`).toBe("1");
    }
  }
});

test("signed out, the sign-in button says it is how to save only once a scenario is open", async ({ app }) => {
  const { page } = app;
  const signin = page.locator("#github-signin");
  // The welcome screen has nothing to save yet.
  await expect(signin).toBeVisible();
  await expect(signin).toHaveAccessibleName("Sign in with GitHub");
  await expect(signin.locator("svg.octicon")).toBeVisible();

  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(signin).toHaveAccessibleName("Sign in to save");
  await expect(signin.locator("svg.octicon")).toBeVisible();
});
