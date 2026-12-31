// Tier 2. Download > Project (.zip): the source and its uploads, with no
// sign-in and whether or not the scenario builds.

import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";

import { editorText } from "../helpers/editor.ts";
import { assertValidCrc32, readZipEntries, type ZipEntry } from "../helpers/zip.ts";
import { expect, test } from "./fixtures.ts";
import { enterWorkspace, failCompiles } from "./workspace.ts";

const ARCHIVE = "tier_two_probe_project.zip";
const IMAGE = Buffer.from("not really a PNG, only bytes to carry");

/** Downloads the project and reads the zip. */
async function downloadProject(page: Page): Promise<ZipEntry[]> {
  await page.locator("#download").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#download-project").click()]);
  expect(download.suggestedFilename()).toBe(ARCHIVE);
  const entries = readZipEntries(await readFile(await download.path()));
  assertValidCrc32(entries);
  await expect(page.locator("#status-text")).toHaveText(`Saved ${ARCHIVE}.`);
  return entries;
}

test("the project zip holds the source and the uploads, also after a failed build", async ({ app }) => {
  const { page, errors } = app;
  // Fails from the start, so no PDF ever shows.
  await failCompiles(page, { line: 3, inside: "scenario" });
  await enterWorkspace(page, { wait: false });
  await expect(page.locator("#status-text")).toHaveText("Build failed.");

  await test.step("PDF and PNG are disabled, and the menu opens on the project row", async () => {
    await page.locator("#download").click();
    await expect(page.locator("#download-pdf")).toBeDisabled();
    await expect(page.locator("#download-png")).toBeDisabled();
    await expect(page.locator("#download-project")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#download-project")).toBeFocused();
    await page.keyboard.press("Escape");
  });

  await page.locator("#upload-open").click();

  await page.locator("#upload-panel-tab-header").click();
  await page.locator("#upload-header").setInputFiles({ name: "probe.png", mimeType: "image/png", buffer: IMAGE });
  await expect(page.locator("#upload-header-card")).toBeVisible();
  await page.keyboard.press("Escape");

  const source = await editorText(page);
  const entries = await downloadProject(page);
  const path = entries.find((entry) => entry.name.endsWith(".typ"))?.name ?? "";
  expect(path).toMatch(/^draft-scenarios\/[a-z]+\/tier_two_probe\.typ$/);
  expect(entries.map((entry) => entry.name).sort()).toEqual(["assets/images/tier_two_probe.png", path]);
  const bytes = (name: string) => Buffer.from(entries.find((entry) => entry.name === name)?.data ?? []);
  expect(bytes("assets/images/tier_two_probe.png")).toEqual(IMAGE);
  expect(bytes(path).toString("utf8")).toBe(source);

  expect(errors, "the page reported errors around the download").toEqual([]);
});
