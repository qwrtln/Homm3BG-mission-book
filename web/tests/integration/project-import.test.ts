// Tier 2. "Open a project file" on the welcome screen: a project .zip becomes
// a local draft, by the button or by a drop, and never replaces one unasked.

import type { Page } from "@playwright/test";
import { downloadZip } from "client-zip";
import { editorText, setEditorText } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, test } from "./fixtures.ts";

const PATH = "draft-scenarios/coops/lantern_road.typ";
const SOURCE = '#import "/lib/book.typ": *\n\n#scenario("Lantern Road")\n\nCarry the lantern.\n';
const IMAGE = "assets/images/lantern.png";
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function projectZip(source = SOURCE): Promise<Buffer> {
  const response = downloadZip([
    { name: PATH, input: source },
    { name: IMAGE, input: PIXEL },
  ]);
  return Buffer.from(await response.arrayBuffer());
}

async function pick(page: Page, buffer: Buffer): Promise<void> {
  await page.locator("#project-file").setInputFiles({ name: "p.zip", mimeType: "application/zip", buffer });
}

/** Drops files on the welcome screen, as a drag from the file manager would. */
async function drop(page: Page, files: { name: string; bytes: Buffer }[]): Promise<void> {
  const data = await page.evaluateHandle(
    (list) => {
      const transfer = new DataTransfer();
      for (const { name, base64 } of list) {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        transfer.items.add(new File([bytes], name));
      }
      return transfer;
    },
    files.map(({ name, bytes }) => ({ name, base64: bytes.toString("base64") })),
  );
  await page.locator("#welcome").dispatchEvent("drop", { dataTransfer: data });
}

async function uploadedPaths(page: Page): Promise<string[]> {
  return page.evaluate(() => [...globalThis.__state!.uploadedFiles.keys()]);
}

async function expectOpened(page: Page, source = SOURCE): Promise<void> {
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  expect(await editorText(page)).toBe(source);
}

/** Reloads to the welcome screen, not to the route of the open scenario. */
async function backToStart(page: Page): Promise<void> {
  await page.goto("/web/app/");
  await expect(page.locator("#welcome")).toBeVisible();
}

test("a picked project opens with its text, title, mode and files, and survives a reload", async ({ app }) => {
  const { page, errors } = app;

  await pick(page, await projectZip());

  await expectOpened(page);
  await expect(page.locator("#header")).toContainText("Lantern Road", { ignoreCase: true });
  expect(await page.evaluate(() => globalThis.__state!.chosenPath)).toBe(PATH);
  expect(await uploadedPaths(page)).toEqual([IMAGE]);

  await backToStart(page);
  const row = page.locator("#resume-list .combobox-item");
  await expect(row).toContainText("Lantern Road", { ignoreCase: true });
  await row.click();
  await expectOpened(page);
  expect(await uploadedPaths(page)).toEqual([IMAGE]);

  expect(errors).toEqual([]);
});

test("a dropped project opens, and anything else says why on the welcome screen", async ({ app }) => {
  const { page, errors } = app;
  const error = page.locator("#project-error");
  const zip = await projectZip();

  await test.step("a picked file that is no archive", async () => {
    await pick(page, Buffer.from("not a zip"));
    await expect(error).toBeVisible();
    await expect(page.locator("#welcome")).toBeVisible();
    await expect(page.locator("#workspace")).toBeHidden();
  });

  await test.step("a dropped file that is no .zip, and two files", async () => {
    await drop(page, [{ name: "notes.txt", bytes: zip }]);
    await expect(error).toHaveText("Drop one project .zip file.");
    await drop(page, [
      { name: "a.zip", bytes: zip },
      { name: "b.zip", bytes: zip },
    ]);
    await expect(error).toHaveText("Drop one project .zip file.");
    await expect(page.locator("#workspace")).toBeHidden();
  });

  await test.step("a dropped project", async () => {
    await drop(page, [{ name: "lantern_road_project.zip", bytes: zip }]);
    await expectOpened(page);
    expect(await uploadedPaths(page)).toEqual([IMAGE]);
  });

  expect(errors).toEqual([]);
});

test("a differing draft is replaced only when the contributor says so", async ({ app }) => {
  const { page, errors } = app;
  const zip = await projectZip();
  const edited = `${SOURCE}\nMy own line.\n`;
  const dialog = page.getByRole("dialog", { name: "Replace your draft?" });
  // Not a reload: leaving this way saves what was just typed.
  const leave = async () => {
    await page.locator("#back-to-welcome").click();
    await page.getByRole("button", { name: "Leave" }).click();
    await expect(page.locator("#welcome")).toBeVisible();
  };

  await pick(page, zip);
  await expectOpened(page);
  await setEditorText(page, edited);
  await leave();

  await test.step("Cancel keeps the draft", async () => {
    await pick(page, zip);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("#welcome")).toBeVisible();
    await expect(page.locator("#project-error")).toBeHidden();
    await page.locator("#resume-list .combobox-item").click();
    expect(await editorText(page)).toBe(edited);
    await leave();
  });

  await test.step("Replace takes the project", async () => {
    await pick(page, zip);
    await dialog.getByRole("button", { name: "Replace" }).click();
    await expectOpened(page);
  });

  await test.step("an identical copy opens without a question", async () => {
    await leave();
    await pick(page, zip);
    await expectOpened(page);
    await expect(dialog).toBeHidden();
  });

  expect(errors).toEqual([]);
});
