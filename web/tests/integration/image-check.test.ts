// The upload panel's image check: a warning for a small or unreadable picture,
// and an offer to shrink one larger than print needs. Every image is made here:
// the repository holds no binary for it.

import { crc32, deflateSync } from "node:zlib";
import type { Page } from "@playwright/test";

import { imageSize } from "../../shared/image-check.ts";
import { editorBox } from "../helpers/editor.ts";
import { expect, test } from "./fixtures.ts";
import { enterWorkspace } from "./workspace.ts";

const SLUG = "tier_two_probe";

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/**
 * A PNG of the given size. `noise` fills it with random colour, so a smaller copy
 * has fewer bytes; `flat` is one bit per pixel of black, which no canvas
 * encodes as tightly.
 */
function png(width: number, height: number, fill: "noise" | "flat" = "flat"): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = fill === "noise" ? 8 : 1; // bit depth
  header[9] = fill === "noise" ? 2 : 0; // colour type: RGB, else greyscale
  const row = 1 + (fill === "noise" ? width * 3 : Math.ceil(width / 8));
  const data = Buffer.alloc(row * height);
  if (fill === "noise") {
    let seed = 1;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 48271) % 2147483647;
      data[i] = i % row === 0 ? 0 : seed % 256;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(data, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const file = (name: string, buffer: Buffer, mimeType = "image/png") => ({ name, mimeType, buffer });

/** A noisy JPEG from the browser's own encoder, with an EXIF orientation put in. */
async function turnedJpeg(page: Page, width: number, height: number, orientation: number): Promise<Buffer> {
  const url = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      const pixels = context.createImageData(w, h);
      for (let i = 0; i < pixels.data.length; i++) pixels.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
      context.putImageData(pixels, 0, 0);
      return canvas.toDataURL("image/jpeg", 1);
    },
    [width, height],
  );
  const jpeg = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
  // APP1: "Exif", a big-endian TIFF header and one tag, the orientation.
  const exif = Buffer.from(
    [
      ...["ffe1", "0022", "457869660000"], // APP1, its length, "Exif"
      ...["4d4d", "002a", "00000008", "0001"], // big-endian TIFF, one entry
      ...["0112", "0003", "00000001", `000${orientation}`, "0000", "00000000"],
    ].join(""),
    "hex",
  );
  return Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)]);
}

/** The size read from what the dialog has staged at a path, or null. */
async function stagedSize(page: Page, path: string): Promise<{ width: number; height: number } | null> {
  const bytes = await page.evaluate((p) => {
    const found = globalThis.__state!.uploadedFiles.get(p);
    return found ? [...found.subarray(0, 4096)] : null;
  }, path);
  return bytes && imageSize(Uint8Array.from(bytes));
}

const stagedLength = (page: Page, path: string) =>
  page.evaluate((p) => globalThis.__state!.uploadedFiles.get(p)?.length, path);

async function openUploads(page: Page): Promise<void> {
  await enterWorkspace(page);
  await page.locator("#upload-open").click();
}

test("a small or unreadable image warns, and one of the right size says nothing", async ({ app }) => {
  const { page, errors } = app;
  await openUploads(page);
  const rows = page.locator("#upload-maps-names .upload-map");
  const notes = rows.locator(".upload-check");

  await page
    .locator("#upload-maps")
    .setInputFiles([file("a.png", png(426, 422)), file("b.png", png(800, 600)), file("c.png", Buffer.from("junk"))]);
  await expect(notes).toHaveText([
    "426 × 422 px. A map this small prints blurry: export it at least 744 px wide.",
    "",
    "This file cannot be read as an image. Export it again and add the new file.",
  ]);

  const header = page.locator("#upload-header-card .upload-check");
  await page.locator("#upload-header").setInputFiles(file("h.png", png(100, 90)));
  await expect(header).toHaveText("100 × 90 px. A header this small prints blurry: use one at least 144 px wide.");
  await page.locator("#upload-header").setInputFiles(file("h.png", png(600, 500)));
  await expect(header).toHaveText("");

  // It only warns: all of them are staged.
  expect(await page.evaluate(() => globalThis.__state!.uploadedFiles.size)).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});

test("a large map is shrunk on request, keeping its name and player counts", async ({ app }) => {
  const { page, errors } = app;
  await openUploads(page);
  const row = page.locator("#upload-maps-names .upload-map");
  const big = png(3000, 1500, "noise");

  await page.locator("#upload-maps").setInputFiles(file("big.png", big));
  await row.getByRole("checkbox", { name: "2", exact: true }).check();
  await row.getByRole("checkbox", { name: "3", exact: true }).check();
  await row.locator(".upload-rename").fill("my_map");
  await expect(row.locator(".upload-check")).toContainText(/^3000 × 1500 px, [\d.]+ MB\. More than print needs\./);
  const before = await row.locator(".upload-preview").getAttribute("src");

  const button = row.getByRole("button", { name: "Shrink to 2480 px, layout 1" });
  await expect(button).toHaveText("Shrink to 2480 px");
  await button.focus();
  await page.keyboard.press("Enter");

  await expect(row.locator(".upload-check")).toHaveText("");
  expect(await stagedSize(page, "assets/maps/my_map.png")).toEqual({ width: 2480, height: 1240 });
  expect(await stagedLength(page, "assets/maps/my_map.png")).toBeLessThan(big.length);
  await expect(row.locator(".upload-rename")).toHaveValue("my_map.png");
  await expect(row.getByRole("checkbox", { name: "2", exact: true })).toBeChecked();
  await expect(row.getByRole("checkbox", { name: "3", exact: true })).toBeChecked();
  await expect(row.locator(".upload-preview")).not.toHaveAttribute("src", before as string);
  // The button is gone, so the focus moves to the row's name.
  await expect(row.locator(".upload-rename")).toBeFocused();
  expect(errors).toEqual([]);
});

test("a JPEG turned by EXIF is shrunk as the preview shows it", async ({ app }) => {
  const { page, errors } = app;
  await openUploads(page);
  await page.locator("#upload-panel-tab-header").click();
  const card = page.locator("#upload-header-card");

  await page.locator("#upload-header").setInputFiles(file("h.jpg", await turnedJpeg(page, 400, 1600, 6), "image/jpeg"));
  await expect(card.locator(".upload-check")).toContainText("1600 × 400 px");
  await card.getByRole("button", { name: "Shrink to 1200 px, header image" }).click();

  await expect(card.locator(".upload-check")).toHaveText("");
  expect(await stagedSize(page, `assets/images/${SLUG}.jpg`)).toEqual({ width: 1200, height: 300 });
  expect(errors).toEqual([]);
});

test("a shrink that fails or saves nothing keeps the original and says so", async ({ app }) => {
  const { page } = app;
  await openUploads(page);
  await page.locator("#upload-panel-tab-header").click();
  const card = page.locator("#upload-header-card");
  const path = `assets/images/${SLUG}.png`;

  const tight = png(4000, 4000);
  await page.locator("#upload-header").setInputFiles(file("h.png", tight));
  await card.getByRole("button", { name: /^Shrink/ }).click();
  await expect(card.locator(".upload-check")).toContainText("Not made smaller: the original has fewer bytes.");
  expect(await stagedLength(page, path)).toBe(tight.length);

  // A sound header over a broken body: the size reads, the picture does not.
  const broken = Buffer.concat([png(2000, 10).subarray(0, 33), Buffer.alloc(40, 7)]);
  await page.locator("#upload-header").setInputFiles(file("h.png", broken));
  await card.getByRole("button", { name: /^Shrink/ }).click();
  await expect(card.locator(".upload-check")).toContainText("Shrinking failed. The original is kept.");
  await expect(card.getByRole("button", { name: /^Shrink/ })).toBeFocused();
  expect(await stagedLength(page, path)).toBe(broken.length);
});

test("an image removed while it shrinks stays removed", async ({ app }) => {
  const { page, errors } = app;
  await openUploads(page);
  const rows = page.locator("#upload-maps-names .upload-map");

  await page
    .locator("#upload-maps")
    .setInputFiles([file("a.png", png(3000, 100, "noise")), file("b.png", png(800, 600))]);
  // Holds the decode, so the removal comes in the middle of the shrink.
  await page.evaluate(() => {
    const real = window.createImageBitmap.bind(window) as (blob: Blob) => Promise<ImageBitmap>;
    const gate = new Promise<void>((resolve) => {
      (window as unknown as { release: () => void }).release = resolve;
    });
    window.createImageBitmap = (async (blob: Blob) => {
      await gate;
      const bitmap = await real(blob);
      document.body.dataset.decoded = "yes";
      return bitmap;
    }) as typeof window.createImageBitmap;
  });
  const button = rows.first().getByRole("button", { name: /^Shrink/ });
  await button.click();
  await expect(button).toBeDisabled();
  await rows.first().getByRole("button", { name: "Remove layout 1" }).click();
  await page.evaluate(() => (window as unknown as { release: () => void }).release());
  await expect(page.locator("body")).toHaveAttribute("data-decoded", "yes");

  await expect(rows).toHaveCount(1);
  await expect(rows.locator(".orig-name")).toHaveText("b.png");
  expect(await page.evaluate(() => globalThis.__state!.uploadedFiles.size)).toBe(1);
  expect(errors).toEqual([]);
});

test("a restored upload is checked again after a reload", async ({ app }) => {
  const { page } = app;
  await enterWorkspace(page);
  await editorBox(page).click();
  await page.keyboard.type("% kept\n");
  await page.locator("#upload-open").click();
  await page.locator("#upload-maps").setInputFiles(file("a.png", png(426, 422)));
  // Sync gate: the local backup holds the upload.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const record = await globalThis.__localStore!.loadRecord(globalThis.__state!.chosenPath as string);
        return record.uploads?.length ?? 0;
      }),
    )
    .toBe(1);

  await page.reload();
  const resume = page.locator("#resume-list .combobox-item");
  const workspace = page.locator("#workspace");
  await expect(page.locator("#workspace:visible, #resume-list .combobox-item:visible").first()).toBeVisible();
  if (await resume.isVisible()) await resume.click();
  await expect(workspace).toBeVisible();
  await page.locator("#upload-open").click();
  await expect(page.locator("#upload-maps-names .upload-check")).toContainText("426 × 422 px");
});

test("the wizard's panes show the same warning", async ({ app }) => {
  const { page, errors } = app;
  await page.locator("#start-wizard").click();
  await page.locator("#wizard-header").setInputFiles(file("h.png", png(100, 90)));
  await expect(page.locator("#wizard-header-card .upload-check")).toContainText("prints blurry");
  expect(errors).toEqual([]);
});
