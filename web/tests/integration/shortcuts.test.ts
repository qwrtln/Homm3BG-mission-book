// Tier 2. The build shortcut (Ctrl/Cmd+Enter, Ctrl/Cmd+S): it works from
// anywhere in the workspace, never fires over a modal dialog or the welcome
// screen, never starts a second compile while one runs, and the four hint
// sites (the Build button's title, the empty and stale PDF texts, the Ready
// status) name it.

import type { Page } from "@playwright/test";
import { editorBox } from "../helpers/editor.ts";
import { BUILT_STATUS, chooseFromMenu, engineCalls, expect, OPEN_ROW, test } from "./fixtures.ts";
import { forgetEngineCalls, holdCompiles, stopOpeningBuild } from "./workspace.ts";

const SCENARIO_NAME = "shortcut probe";

/** Picks the blank Clash template, names it and presses "Open editor". */
async function startBlank(page: Page): Promise<void> {
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await page.locator("#go").click();
}

/**
 * Starts a blank Clash scenario, landing in the workspace.
 */
async function openWorkspace(page: Page): Promise<void> {
  await startBlank(page);
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  await forgetEngineCalls(page); // the tests count the builds they ask for
}

/**
 * Leaves the workspace for the welcome screen, parking the open scenario
 * behind its resume row.
 */
async function parkScenario(page: Page): Promise<void> {
  await page.locator("#back-to-welcome").click();
  await expect(page.locator("#workspace")).toBeHidden();
  await expect(page.locator(OPEN_ROW)).toBeVisible();
}

/**
 * Installs a keydown listener after the app's own, and reports whether the
 * next keydown it sees was already defaultPrevented when it ran.
 */
async function watchDefaultPrevented(page: Page): Promise<void> {
  await page.evaluate(() => {
    globalThis.__lastDefaultPrevented = null;
    document.addEventListener("keydown", (event: KeyboardEvent) => {
      globalThis.__lastDefaultPrevented = event.defaultPrevented;
    });
  });
}

/**
 */
async function lastDefaultPrevented(page: Page): Promise<boolean | null | undefined> {
  return page.evaluate(() => globalThis.__lastDefaultPrevented);
}

/**
 * The recorded compile calls so far.
 */
async function compileCalls(page: Page): Promise<unknown[]> {
  return (await engineCalls(page)).filter((call) => call.method === "Worker.compile");
}

test.describe("Ctrl/Cmd+Enter and Ctrl/Cmd+S build from the workspace", () => {
  test("Ctrl+Enter from anywhere, and Ctrl+S, each start exactly one compile", async ({ app }) => {
    const { page } = app;
    const build = page.locator("#build");
    await expect(build).toHaveAttribute("title", "Build PDF (Ctrl+Enter)");
    await openWorkspace(page);
    await expect(build).toHaveAttribute("title", "Build PDF (Ctrl+Enter)");

    const buildsOnce = async (key: string) => {
      await forgetEngineCalls(page);
      await page.keyboard.press(key);
      await expect.poll(async () => (await compileCalls(page)).length).toBe(1);
      await expect(build).toHaveText("Build PDF");
      await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
      expect(await compileCalls(page)).toHaveLength(1);
    };

    await test.step("focus in the editor", async () => {
      await editorBox(page).click();
      await buildsOnce("Control+Enter");
    });
    await test.step("focus on the PDF pane", async () => {
      await page.locator("#pdf-body").click();
      await buildsOnce("Control+Enter");
    });
    await test.step("focus on the page body", async () => {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await buildsOnce("Control+Enter");
    });
    await test.step("Ctrl+S, which is default-prevented", async () => {
      await watchDefaultPrevented(page);
      await buildsOnce("Control+S");
      expect(await lastDefaultPrevented(page)).toBe(true);
    });
  });

  test("a build key during a held build starts no second compile and does not stop it", async ({ app }) => {
    const { page } = app;
    await openWorkspace(page);
    await holdCompiles(page);

    await page.keyboard.press("Control+Enter");
    await expect.poll(async () => (await compileCalls(page)).length).toBe(1);
    await expect(page.locator("#build")).toHaveText("Stop");
    await expect(page.locator("#build")).toHaveAttribute("title", "Stop the build");

    await page.keyboard.press("Control+Enter");
    await page.keyboard.press("Control+S");
    expect(await compileCalls(page)).toHaveLength(1);
    await expect(page.locator("#build")).toHaveText("Stop");
  });

  test("with About open over the workspace, Ctrl+Enter starts no compile and Ctrl+S is still default-prevented", async ({
    app,
  }) => {
    const { page } = app;
    await openWorkspace(page);
    await chooseFromMenu(page, "about-open");
    await expect(page.locator("#about-dialog")).toBeVisible();
    await watchDefaultPrevented(page);

    await page.keyboard.press("Control+Enter");
    expect(await compileCalls(page)).toHaveLength(0);
    expect(await lastDefaultPrevented(page)).toBe(true);

    await page.keyboard.press("Control+S");
    expect(await compileCalls(page)).toHaveLength(0);
    expect(await lastDefaultPrevented(page)).toBe(true);
  });

  test("on the welcome screen, Ctrl+Enter starts no compile and Ctrl+S is not default-prevented", async ({ app }) => {
    const { page } = app;
    await watchDefaultPrevented(page);

    await page.keyboard.press("Control+Enter");
    expect(await compileCalls(page)).toHaveLength(0);

    await page.keyboard.press("Control+S");
    expect(await compileCalls(page)).toHaveLength(0);
    expect(await lastDefaultPrevented(page)).toBe(false);
  });

  test("on the welcome screen with a parked scenario, Ctrl+Enter starts no compile and Ctrl+S is not default-prevented", async ({
    app,
  }) => {
    const { page } = app;
    await openWorkspace(page);
    await parkScenario(page);
    await watchDefaultPrevented(page);

    await page.keyboard.press("Control+Enter");
    expect(await compileCalls(page)).toHaveLength(0);

    await page.keyboard.press("Control+S");
    expect(await compileCalls(page)).toHaveLength(0);
    expect(await lastDefaultPrevented(page)).toBe(false);
  });
});

test("on macOS the empty PDF text names the Cmd key", async ({ app }) => {
  const { page } = app;
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
    Object.defineProperty(Navigator.prototype, "platform", { get: () => "MacIntel" });
  });
  await page.reload();
  const release = await holdCompiles(page);
  await startBlank(page);
  await stopOpeningBuild(page, release);
  await expect(page.locator("#pdf-empty")).toHaveText("No PDF yet. Press Build PDF or ⌘↩.");
});
