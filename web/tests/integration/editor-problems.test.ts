// Tier 2. The editor's problems: a lint finding and its fix, beside the failed
// build's error, and none of them on an old LaTeX draft.

import type { Page } from "@playwright/test";
import { appendToEditorLine, editorText, setEditorText } from "../helpers/editor.ts";
import { expect, test } from "./fixtures.ts";
import { enterWorkspace, failCompiles } from "./workspace.ts";

const problems = (page: Page) => page.evaluate(() => (window.__editor as NonNullable<Window["__editor"]>).problems());

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const rulesShown = async (page: Page) => (await problems(page)).map((problem) => problem.rule);

test("a finding shows, its fix repairs the text, and it lives beside a build error", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  const original = await editorText(page);
  const tooltip = page.locator(".cm-tooltip-lint");

  await test.step("a finding shows, its button fixes it and undo brings it back", async () => {
    await setEditorText(page, "Draw a card.\n");
    await expect.poll(() => problems(page)).toEqual([{ line: 1, rule: "book-caps", severity: "error" }]);
    await expect(page.locator(".build-error-line")).toHaveCount(0);
    await page.locator(".cm-lintRange-error").hover();
    await expect(tooltip).toContainText("is a book term");
    await tooltip.locator("button", { hasText: 'Write "Card"' }).click();
    expect(await editorText(page)).toBe("Draw a Card.\n");
    await expect.poll(() => rulesShown(page)).toEqual([]);
    await page.evaluate(() => (window.__editor as NonNullable<Window["__editor"]>).undo());
    expect(await editorText(page)).toBe("Draw a card.\n");
    await expect.poll(() => rulesShown(page)).toEqual(["book-caps"]);
  });

  await test.step("several findings of one rule are fixed at once", async () => {
    await setEditorText(page, "A card and a unit.\n");
    await expect.poll(() => rulesShown(page)).toEqual(["book-caps", "book-caps"]);
    await page.locator(".cm-lintRange-error").first().hover();
    await tooltip.locator("button", { hasText: "Fix all 2" }).click();
    expect(await editorText(page)).toBe("A Card and a Unit.\n");
  });

  await test.step("a contradiction in the scenario shows as a warning, with no fix", async () => {
    await setEditorText(page, "== Scenario Length\n\n12 Rounds\n\n== Timed Events\n\n*14th Round:*\n- Draw.\n");
    await expect.poll(() => problems(page)).toEqual([{ line: 7, rule: "event-after-end", severity: "warning" }]);
    await page.locator(".cm-lintRange-warning").hover();
    await expect(tooltip).toContainText("The Scenario ends after Round 12");
    await expect(tooltip.locator("button")).toHaveCount(0);
  });

  await test.step("trailing space is left alone on the cursor's line", async () => {
    // setText() puts the cursor on line 1.
    await setEditorText(page, "one \ntwo \n");
    await expect.poll(() => problems(page)).toEqual([{ line: 2, rule: "trailing-whitespace", severity: "error" }]);
  });

  await test.step("the build's error and a finding are shown together, and a rebuild clears only the error", async () => {
    await setEditorText(page, original);
    await appendToEditorLine(page, 2, " #foo and a card");
    await failCompiles(page, { line: 3, inside: "scenario" });
    await page.locator("#build").click();
    await expect(page.locator("#status-text")).toHaveText("Build failed.");
    await expect.poll(async () => (await rulesShown(page)).sort()).toEqual(["book-caps", "build"]);
    await expect(page.locator(".build-error-line")).toHaveCount(1);

    await page.evaluate(() => {
      delete globalThis.__stubCompileResult;
    });
    await page.locator("#build").click();
    await expect(page.locator("#status-text")).toHaveText(/^Built /);
    await expect.poll(() => rulesShown(page)).toEqual(["book-caps"]);
    await expect(page.locator(".build-error-line")).toHaveCount(0);
  });

  expect(errors, "the page reported errors with problems shown").toEqual([]);
});

test("a map with no file offers the name that was meant, and an upload settles it", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  const tooltip = page.locator(".cm-tooltip-lint");
  const found = [{ line: 1, rule: "map-not-found", severity: "error" }];

  await test.step("an old name of a book map is replaced by its new one", async () => {
    await setEditorText(page, '#map("medium.png", width: 9cm)\n');
    await expect.poll(() => problems(page)).toEqual(found);
    await page.locator(".cm-lintRange-error").hover();
    await expect(tooltip).toContainText("Perhaps you meant");
    await tooltip.locator("button", { hasText: "random_scenario_medium.png" }).click();
    expect(await editorText(page)).toBe('#map("random_scenario_medium.png", width: 9cm)\n');
    await expect.poll(() => problems(page)).toEqual([]);
  });

  await test.step("the problem goes when the map is uploaded, with no edit", async () => {
    await setEditorText(page, '#map("tier_two_probe_2p.png", width: 9cm)\n');
    await expect.poll(() => problems(page)).toEqual(found);
    await page.locator("#upload-open").click();
    await page.locator("#upload-maps").setInputFiles({ name: "any_2p.png", mimeType: "image/png", buffer: PIXEL });
    await expect.poll(() => problems(page)).toEqual([]);
  });

  expect(errors).toEqual([]);
});

test("an old .tex draft shows no problems", async ({ app }) => {
  const { page } = app;
  await page.evaluate(() =>
    localStorage.setItem("wasm-scenario-builder:draft:draft-scenarios/clash/old_probe.tex", "a card \n2 :gold:"),
  );
  await page.clock.install();
  await page.goto("/web/app/#/drafts/clash/old_probe");
  await page.reload();
  await expect(page.locator("#workspace")).toBeVisible();
  await page.clock.runFor(2000);
  expect(await problems(page)).toEqual([]);
});
