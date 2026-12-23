// Tier 2. A browser draft from before the book moved to Typst is a .tex file:
// it still opens and downloads, and it does not build.

import { editorText } from "../helpers/editor.ts";
import { engineCalls, expect, test } from "./fixtures.ts";

const PATH = "draft-scenarios/clash/old_probe.tex";
const TEXT = "\\addscenariosection{1}{Clash Scenario}{Old Probe}{\\images/title.png}\n";

test("an old .tex draft opens and downloads, and does not build", async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(
    ([path, text]) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text),
    [PATH, TEXT],
  );
  await page.goto("/web/app/#/drafts/clash/old_probe");
  await page.reload();

  await expect(page.locator("#workspace")).toBeVisible();
  expect(await editorText(page)).toBe(TEXT);
  await expect(page.locator("#status-text")).toContainText("This draft is LaTeX");
  await expect(page.locator("#build")).toBeDisabled();
  await page.keyboard.press("Control+Enter");
  expect((await engineCalls(page)).filter((call) => call.method === "Worker.compile")).toEqual([]);

  await page.locator("#download").click();
  await expect(page.locator("#download-pdf")).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#download-source").click()]);
  expect(download.suggestedFilename()).toBe("old_probe.tex");
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  expect(Buffer.concat(chunks).toString("utf8")).toBe(TEXT);

  expect(errors, "the page reported errors with an old draft").toEqual([]);
});
