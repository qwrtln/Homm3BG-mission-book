// Tier 2. Art in the open scenario: an upload and one of the book's pictures,
// each inserted from the Maps & images dialog as one edit.

import type { Page } from "@playwright/test";
import { editorText } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, test } from "./fixtures.ts";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const png = (name: string) => ({ name, mimeType: "image/png", buffer: PIXEL });

function stagedPaths(page: Page): Promise<string[]> {
  return page.evaluate(() => [...globalThis.__state!.uploadedFiles.keys()].sort());
}

async function openBlank(page: Page): Promise<void> {
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill("Art Probe");
  await page.locator("#go").click();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
}

test("an upload and a picture of the book are staged, inserted and undone", async ({ app }) => {
  const { page, errors } = app;
  await openBlank(page);
  const before = await editorText(page);
  const dialog = page.locator("#upload-dialog");
  const cards = page.locator(".upload-art");

  await test.step("an upload never takes the name of one of the book's pictures", async () => {
    await page.locator("#upload-open").click();
    await page.locator("#upload-panel-tab-art").click();
    await page.locator("#upload-art").setInputFiles([png("mine.png"), png("bless.png")]);
    await expect(cards).toHaveCount(2);
    expect(await stagedPaths(page)).toEqual(["assets/art/bless_2.png", "assets/art/mine.png"]);
    await expect(cards.first()).toContainText("this small prints blurry");
    await cards.nth(1).getByRole("button", { name: "Remove bless_2.png" }).click();
    await expect(cards).toHaveCount(1);
  });

  await test.step("in the text: one edit, which the notice takes back", async () => {
    await cards.getByRole("button", { name: "Insert in the text" }).click();
    await expect(dialog).toBeHidden();
    expect(await editorText(page)).toContain('#align(center, picture("art/mine.png", width: 60%, opacity: 20%))');
    await page.getByRole("button", { name: "Undo" }).click();
    expect(await editorText(page)).toBe(before);
    await page.locator("#upload-open").click();
    await cards.getByRole("button", { name: "Insert in the text" }).click();
  });

  await test.step("a rename follows into the source when the box is left", async () => {
    await page.locator("#upload-open").click();
    const name = cards.getByRole("textbox");
    await name.fill("dragon");
    await name.blur();
    await expect(name).toHaveValue("dragon.png");
    expect(await editorText(page)).toContain('picture("art/dragon.png"');
    expect(await stagedPaths(page)).toEqual(["assets/art/dragon.png"]);
  });

  await test.step("one of the book's pictures goes behind the page, and nothing is staged for it", async () => {
    await page.locator("#upload-art-pick").click();
    const library = page.locator("#art-dialog");
    await library.locator("#art-search").fill("bless");
    await library.getByRole("button", { name: "bless.png" }).click();
    await library.getByRole("button", { name: "Insert behind the page" }).click();
    await expect(library).toBeHidden();
    await expect(dialog).toBeHidden();
    expect(await editorText(page)).toContain('#backdrop("art/bless.png", x: 10.5cm');
    expect(await stagedPaths(page)).toEqual(["assets/art/dragon.png"]);
  });

  await test.step("the build gets the upload", async () => {
    await page.locator("#build").click();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    const sent = await page.evaluate(() => {
      const compiles = (globalThis.__stubEngineCalls ?? []).filter(({ method }) => method === "Worker.compile");
      const [job] = (compiles.at(-1)?.args ?? []) as { files: { path: string }[] }[];
      return job.files.map((file) => file.path);
    });
    expect(sent).toContain("assets/art/dragon.png");
  });

  await test.step("a reload keeps the upload", async () => {
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const record = await globalThis.__localStore!.loadRecord(globalThis.__state!.chosenPath!);
          return record.uploads?.map((upload) => upload.path);
        }),
      )
      .toEqual(["assets/art/dragon.png"]);
    await page.reload();
    await expect(page.locator("#workspace")).toBeVisible();
    await page.locator("#upload-open").click();
    await page.locator("#upload-panel-tab-art").click();
    await expect(cards).toHaveCount(1);
    await expect(cards.getByRole("textbox")).toHaveValue("dragon.png");
  });

  expect(errors).toEqual([]);
});
