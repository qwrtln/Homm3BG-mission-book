// Tier 2 helpers shared by the specs that drive the workspace. Not a test file:
// the name does not match `*.test.ts`, so Playwright does not run it.

import type { Page } from "@playwright/test";
import { BUILT_STATUS, expect, openScenarioList } from "./fixtures.ts";

// Long enough to pass scenario-name.ts's MIN_SCENARIO_NAME_LENGTH, and not a real scenario
// name: commitEntry uses it as the file's own identity, never the entry's.
export const SCENARIO_NAME = "tier two probe";

/**
 * Makes every stub compile wait, so an opened scenario has no PDF and its
 * build stays in flight. Call it before the scenario opens.
 *
 * @returns releases the held compiles, and stops holding new ones
 */
export async function holdCompiles(page: Page): Promise<() => Promise<void>> {
  await page.evaluate(() => {
    globalThis.__stubCompileHold = new Promise<void>((resolve) => {
      globalThis.__releaseCompileHold = resolve;
    });
  });
  return () =>
    page.evaluate(() => {
      globalThis.__stubCompileHold = null;
      globalThis.__releaseCompileHold?.();
    });
}

/**
 * Makes every stub compile answer with a PDF of blank pages, one pdf.js draws
 * with no fonts. Call it before the scenario opens.
 */
export async function compileBlankPages(page: Page, pages: number): Promise<void> {
  await page.evaluate((count: number) => {
    const kids = Array.from({ length: count }, (_, i) => `${i + 3} 0 R`).join(" ");
    const pdf = [
      "%PDF-1.4",
      "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj",
      `2 0 obj<</Type/Pages/Kids[${kids}]/Count ${count}>>endobj`,
      ...Array.from(
        { length: count },
        (_, i) => `${i + 3} 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj`,
      ),
      "trailer<</Root 1 0 R>>",
      "%%EOF",
      "",
    ].join("\n");
    globalThis.__stubCompileResult = () => ({ pdf: new TextEncoder().encode(pdf), diagnostics: [] });
  }, pages);
}

/**
 * Stops the build that opening started, leaving the PDF pane empty, and lets
 * later compiles answer at once. Call holdCompiles() before opening. Forgets
 * the engine calls recorded so far, so a test counts only its own.
 *
 * @param release what holdCompiles() returned
 */
export async function stopOpeningBuild(page: Page, release: () => Promise<void>): Promise<void> {
  await page.locator("#build", { hasText: "Stop" }).click();
  await expect(page.locator("#status-text")).toHaveText("Build stopped.");
  await release();
  await forgetEngineCalls(page);
}

/** Empties the stub engine's record. */
export async function forgetEngineCalls(page: Page): Promise<void> {
  await page.evaluate(() => {
    globalThis.__stubEngineCalls = [];
  });
}

/**
 * Walks the welcome screen into the workspace: pick the first offered
 * scenario, name it, press "Open editor".
 *
 * Never asserts *which* scenario — it reads the row the app rendered and
 * carries that title forward, so writing a new scenario cannot break this.
 *
 * @param page
 * @param options wait false returns before the opening build ends, for a test
 *   that holds it or answers it with its own pages
 */
export async function enterWorkspace(page: Page, { wait = true }: { wait?: boolean } = {}): Promise<string> {
  const results = await openScenarioList(page);
  const first = results.first();
  const title = ((await first.textContent()) as string).trim();
  // click() dispatches a real mousedown, which is what SearchCombobox.tsx listens for.
  await first.click();
  await expect(page.locator("#search")).toHaveValue(title);

  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await expect(page.locator("#go")).toBeEnabled();
  await page.locator("#go").click();

  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#header-actions")).toBeVisible();
  if (wait) {
    // The opening build is the last step, so the workspace is settled after it.
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    await expect(page.locator("#pdf-body canvas.pdf-page")).toHaveCount(3);
  }
  return title;
}

/**
 * Makes every stub compile fail with one error on `line` of the file `inside`
 * names: "scenario" is the scenario being built, "macros" the book's layout.
 * The error marks a "#foo" on that line, when there is one.
 *
 * @param page
 * @param error
 */
export async function failCompiles(page: Page, error: { line: number; inside: "scenario" | "macros" }): Promise<void> {
  await page.evaluate(({ line, inside }: { line: number; inside: string }) => {
    globalThis.__stubCompileResult = (options) => {
      const scenario = `${options.inputs.scenario}.typ`;
      const source = String(options.files.find((file) => file.path === scenario)?.content ?? "");
      const text = source.split("\n")[line - 1] ?? "";
      const from = Math.max(text.indexOf("#foo"), 0);
      return {
        pdf: null,
        diagnostics: [
          {
            path: inside === "scenario" ? `/${scenario}` : "/lib/book.typ",
            range: `${line - 1}:${from}-${line - 1}:${text.length}`,
            severity: "error",
            message: "unknown variable: foo",
          },
        ],
      };
    };
  }, error);
}
