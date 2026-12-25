// Tier 2. A browser draft from before the book moved to Typst is a .tex file:
// it still opens and downloads, and it does not build.

import { editorText } from "../helpers/editor.ts";
import { engineCalls, expect, test } from "./fixtures.ts";

const PATH = "draft-scenarios/clash/old_probe.tex";
const MUTED_KEY = "wasm-scenario-builder:latex-notice-muted";
const TEXT = "\\addscenariosection{1}{Clash Scenario}{Old Probe}{\\images/title.png}\n";

test("an old .tex draft opens and downloads, and does not build", async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(
    ([path, text]) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text),
    [PATH, TEXT],
  );
  await page.clock.install(); // the arrow's wait is skipped, not sat through
  await page.goto("/web/app/#/drafts/clash/old_probe");
  await page.reload();

  await expect(page.locator("#workspace")).toBeVisible();
  expect(await editorText(page)).toBe(TEXT);
  const notice = page.locator("#latex-dialog");
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("save it and send it as a pull request");
  // After a moment an arrow leads to where saving is.
  await expect(page.locator("#fork-arrow")).toHaveCount(0);
  await page.clock.fastForward(2500);
  await expect(page.locator("#fork-arrow")).toBeVisible();
  // Signed out there is one button to point at: one stroke, one head.
  await expect(page.locator("#fork-arrow .arrow-stroke")).toHaveCount(1);
  await expect(page.locator("#fork-arrow .arrow-head")).toHaveCount(1);
  await notice.getByRole("button", { name: "OK" }).click();
  await expect(page.locator("#fork-arrow")).toHaveCount(0);
  await expect(notice).toBeHidden();
  await expect(page.locator("#status-text")).toContainText("LaTeX draft");
  await expect(page.locator("#pdf-empty")).toHaveText("LaTeX draft: it cannot be built.");
  await expect(page.locator("#build")).toBeDisabled();
  await page.keyboard.press("Control+Enter");
  expect((await engineCalls(page)).filter((call) => call.method === "Worker.compile")).toEqual([]);

  // Every opening tells again, until the box is ticked.
  await page.reload();
  await expect(notice).toBeVisible();
  await notice.getByRole("checkbox").check();
  await notice.getByRole("button", { name: "OK" }).click();
  // The choice is stored as the notice closes; a reload before that would lose it.
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), MUTED_KEY)).toBe("1");
  await page.reload();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toContainText("LaTeX draft");
  await expect(notice).toBeHidden();

  await page.locator("#download").click();
  await expect(page.locator("#download-pdf")).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#download-source").click()]);
  expect(download.suggestedFilename()).toBe("old_probe.tex");
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  expect(Buffer.concat(chunks).toString("utf8")).toBe(TEXT);

  expect(errors, "the page reported errors with an old draft").toEqual([]);
});
