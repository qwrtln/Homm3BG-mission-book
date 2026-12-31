// Tier 2. A project downloaded in one browser opens in another, one that has
// never seen it, with the same source and files.

import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { editorText, setEditorText } from "../helpers/editor.ts";
import { forbidRawDownloads, installEngineStub, installGithubStub, turnAutoBuildOff } from "../stubs/install-stubs.ts";
import { BUILT_STATUS, expect, test } from "./fixtures.ts";
import { enterWorkspace } from "./workspace.ts";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function openScenario(page: Page) {
  return {
    text: await editorText(page),
    ...(await page.evaluate(() => {
      const { chosenPath, uploadedFiles } = globalThis.__state!;
      return { chosenPath, files: [...uploadedFiles].map(([path, bytes]) => [path, [...bytes]]).sort() };
    })),
  };
}

test("a project moves to another browser unchanged", async ({ app, browser, baseURL }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await setEditorText(page, `${await editorText(page)}\n// Zażółć — my own line\n`);
  await page.locator("#upload-open").click();
  await page.locator("#upload-header").setInputFiles({ name: "h.png", mimeType: "image/png", buffer: PIXEL });
  await page.locator("#upload-maps").setInputFiles([
    { name: "a_2p.png", mimeType: "image/png", buffer: PIXEL },
    { name: "b_3-4p.png", mimeType: "image/png", buffer: PIXEL },
  ]);
  await page.locator("#upload-art").setInputFiles({ name: "c.png", mimeType: "image/png", buffer: PIXEL });
  await expect.poll(async () => (await openScenario(page)).files.length).toBe(4);
  await page.keyboard.press("Escape");
  const before = await openScenario(page);

  await page.locator("#download").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#download-project").click()]);
  const buffer = await readFile(await download.path());

  const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
  const other = await context.newPage();
  other.on("pageerror", (error) => errors.push(String(error)));
  await installEngineStub(other);
  await installGithubStub(other, []);
  await forbidRawDownloads(other, errors);
  await turnAutoBuildOff(other);
  await other.goto("/web/app/");
  await other
    .locator("#project-file")
    .setInputFiles({ name: download.suggestedFilename(), mimeType: "application/zip", buffer });

  await expect(other.locator("#status-text")).toHaveText(BUILT_STATUS);
  expect(await openScenario(other)).toEqual(before);
  await context.close();
  expect(errors).toEqual([]);
});
