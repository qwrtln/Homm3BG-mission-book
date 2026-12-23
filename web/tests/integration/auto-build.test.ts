// Tier 2. "Build as you type": the PDF rebuilds after a pause in typing, and
// the menu switches that off.

import type { Page } from "@playwright/test";

import {
  editorCursor,
  editorHasFocus,
  editorLine,
  editorLineCount,
  editorText,
  focusEditor,
  setEditorSelection,
} from "../helpers/editor.ts";
import { chooseFromMenu, engineCalls, expect, test } from "./fixtures.ts";
import { enterWorkspace } from "./workspace.ts";

const KEY = "wasm-scenario-builder:auto-build";
// Generous: the app itself waits a moment before it builds.
const SLOW = { timeout: 30000 };

// Registered before the fixture's own script, which keeps a value already set.
test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, "on");
  }, KEY);
});

/** The scenario text each compile so far was given. */
async function compiled(page: Page): Promise<string[]> {
  const calls = await engineCalls(page);
  return calls
    .filter((call) => call.method === "Worker.compile")
    .map((call) => {
      const request = call.args[0] as { files: { content: unknown }[] };
      return String(request.files.at(-1)?.content);
    });
}

/** Waits until the pane shows a PDF of the editor's text and no build shows. */
async function settled(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const s = window.__state;
          return s !== undefined && !s.building && s.lastPdf !== null && s.pdfSource === window.__editor?.getText();
        }),
      SLOW,
    )
    .toBe(true);
}

/** Puts the cursor after the last character, in the focused editor. */
async function cursorToEnd(page: Page): Promise<void> {
  const line = (await editorLineCount(page)) - 1;
  await setEditorSelection(page, { line, ch: (await editorLine(page, line)).length });
  await focusEditor(page);
}

/** Opens a scenario, waits for its first PDF and readies the editor for typing. */
async function openAndSettle(page: Page): Promise<number> {
  await enterWorkspace(page);
  await settled(page);
  await cursorToEnd(page);
  return (await compiled(page)).length;
}

test("a pause after typing builds once, with the newest text", async ({ app }) => {
  const { page, errors } = app;
  const before = await openAndSettle(page);

  await page.keyboard.type("newest words");
  await expect.poll(async () => (await compiled(page)).length, SLOW).toBe(before + 1);
  await settled(page);

  const all = await compiled(page);
  expect(all).toHaveLength(before + 1);
  expect(all.at(-1)).toBe(await editorText(page));
  expect(all.at(-1)).toContain("newest words");
  expect(errors.filter((e) => !e.includes("ERR_BLOCKED_BY_CLIENT"))).toEqual([]);
});

test("a broken source shows its error, and the repair clears it, with no press", async ({ app }) => {
  const { page } = app;
  await openAndSettle(page);
  await page.evaluate(() => {
    globalThis.__stubCompileResult = (options) => {
      const broken = options.files.some((file) => String(file.content).includes("BROKEN"));
      const diagnostic = { path: "/lib/book.typ", range: "0:0-0:1", severity: "error", message: "unknown variable" };
      return broken
        ? { pdf: null, diagnostics: [diagnostic] }
        : { pdf: Uint8Array.from(globalThis.__stubPdfBytes), diagnostics: [] };
    };
  });

  await page.keyboard.type("BROKEN");
  await expect(page.locator("#error-panel")).toBeVisible(SLOW);
  // The failed build's own status stays: nothing promises a rebuild.
  await expect(page.locator("#status-text")).toHaveText("Build failed.");

  for (let i = 0; i < "BROKEN".length; i += 1) await page.keyboard.press("Backspace");
  await page.keyboard.type("mended");
  await expect(page.locator("#error-panel")).toBeHidden(SLOW);
  await settled(page);
});

test("focus, cursor and typing in progress survive an automatic build", async ({ app }) => {
  const { page } = app;
  const before = await openAndSettle(page);
  await page.evaluate(() => {
    const hold = new Promise<void>((resolve) => {
      (window as unknown as { releaseCompile: () => void }).releaseCompile = resolve;
    });
    globalThis.__stubCompileHold = hold;
  });

  await page.keyboard.type("first");
  await expect.poll(async () => (await compiled(page)).length, SLOW).toBe(before + 1);
  await page.keyboard.type(" second");
  const cursor = await editorCursor(page);
  await page.evaluate(() => (window as unknown as { releaseCompile: () => void }).releaseCompile());

  await expect.poll(async () => (await compiled(page)).length, SLOW).toBe(before + 2);
  await settled(page);
  expect(await editorHasFocus(page)).toBe(true);
  expect(await editorCursor(page)).toEqual(cursor);
  await page.keyboard.type(" third");
  expect(await editorText(page)).toContain("first second third");
});

test("an upload builds", async ({ app }) => {
  const { page } = app;
  const before = await openAndSettle(page);

  await page.locator("#upload-open").click();
  await page.locator("#upload-header").setInputFiles({
    name: "probe-header.png",
    mimeType: "image/png",
    buffer: Buffer.from("not really an image, and never decoded"),
  });
  await expect.poll(async () => (await compiled(page)).length, SLOW).toBe(before + 1);
});

test.describe("on a controlled clock", () => {
  // Installed before the app loads, so every timer of the page is the clock's.
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  /** Stops the clock, so only runFor() moves it from here on. */
  async function freeze(page: Page): Promise<void> {
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 5000);
  }

  test("steady typing does not build before the pause", async ({ app }) => {
    const { page } = app;
    const before = await openAndSettle(page);
    await freeze(page);

    for (const word of ["one ", "two ", "three ", "four "]) {
      await page.keyboard.type(word);
      await page.clock.runFor(250);
    }
    expect(await compiled(page)).toHaveLength(before);

    await page.clock.runFor(150);
    await expect.poll(async () => (await compiled(page)).length).toBe(before + 1);
  });

  test("with the mode off nothing builds, and the choice survives a reload", async ({ app }) => {
    const { page } = app;
    const before = await openAndSettle(page);
    const toggle = page.locator("#auto-build-toggle");

    await chooseFromMenu(page, "auto-build-toggle");
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await cursorToEnd(page);
    await freeze(page);
    await page.keyboard.type("unbuilt words");
    await page.clock.runFor(10000);
    expect(await compiled(page)).toHaveLength(before);
    await expect(page.locator("#status-text")).toContainText("to rebuild.");

    await page.clock.resume();
    await page.reload();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe("off");
  });
});

test("Build is greyed out while the mode is on, and comes back with it off", async ({ app }) => {
  const { page } = app;
  await enterWorkspace(page);
  const build = page.locator("#build");
  await expect(build).toBeDisabled();
  await expect(build).toHaveText("Build PDF");
  await chooseFromMenu(page, "auto-build-toggle");
  await expect(build).toBeEnabled();
});
