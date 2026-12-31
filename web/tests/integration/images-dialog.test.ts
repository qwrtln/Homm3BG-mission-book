// Tier 2. The Maps & images dialog: one tab for each kind, and a double-click
// on the PDF that opens it on a map's card or the header picture's. The stub
// compiler answers with the maps' places given here, as lib/book.typ reports them.

import type { Page } from "@playwright/test";

import { editorCursor, setEditorText } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, openCreate, test } from "./fixtures.ts";
import { enterWorkspace } from "./workspace.ts";

/** The stub's pages are this wide, in points. */
const PAGE_WIDTH = 297;
/** A spot on the header picture, and one on the banner beside it, in points. */
const HEADER = { x: 112, y: 95 };
const BANNER = { x: 230, y: 95 };
const SLUG = "tier_two_probe";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const png = (name: string) => ({ name, mimeType: "image/png", buffer: PIXEL });

interface Box {
  name: string;
  top: number;
}

/** The middle of the map at this place, in points. */
const middle = (top: number) => ({ x: 130, y: top + 20 });

/** Answers every compile with the stub's PDF and these maps, one under the other on page 1. */
async function placeMaps(page: Page, maps: Box[]): Promise<void> {
  await page.evaluate((boxes: Box[]) => {
    globalThis.__stubCompileResult = () => ({
      pdf: new Uint8Array(globalThis.__stubPdfBytes),
      diagnostics: [],
      maps: boxes.map((box) => ({ ...box, page: 1, left: 80, width: 100, height: 40, captions: [] })),
    });
  }, maps);
}

async function build(page: Page, source: string): Promise<void> {
  await setEditorText(page, source);
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  await expect(page.locator("#pdf-body canvas.pdf-page")).toHaveCount(3);
}

/** A spot of the first page, given in points, in the canvas's own pixels. */
async function onPage(page: Page, point: { x: number; y: number }): Promise<{ x: number; y: number }> {
  const box = await page.locator("#pdf-body canvas.pdf-page").first().boundingBox();
  if (!box) throw new Error("No page is shown.");
  const scale = box.width / PAGE_WIDTH;
  return { x: point.x * scale, y: point.y * scale };
}

async function doubleClick(page: Page, point: { x: number; y: number }): Promise<void> {
  const position = await onPage(page, point);
  await page.locator("#pdf-body canvas.pdf-page").first().dblclick({ position });
}

const source = (lines: string[]) =>
  ['#scenario(title: [A], image: "images/spells/bless.png")', "", ...lines, "", "The end.", ""].join("\n");
const map = (name: string, y: number) => `#map("${name}", width: 4cm, at: (5cm, ${y}cm))`;

test("the dialog has a tab for each kind, by pointer and by keyboard", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await page.locator("#upload-open").click();
  const dialog = page.locator("#upload-dialog");
  const tabs = dialog.getByRole("tab");
  const done = page.locator("#upload-done");
  const fields = ["#upload-maps-field", "#upload-header-field", "#upload-art-field"].map((id) => page.locator(id));
  const shows = async (at: number) => {
    await expect(tabs.nth(at)).toHaveAttribute("aria-selected", "true");
    for (const [index, field] of fields.entries()) await expect(field).toBeVisible({ visible: index === at });
  };

  await test.step("Maps shows first, and Done stays put from tab to tab", async () => {
    await expect(tabs).toHaveText(["Maps", "Header image", "Art"]);
    await shows(0);
    const place = await done.boundingBox();
    for (const at of [1, 2]) {
      await tabs.nth(at).click();
      await shows(at);
      expect(await done.boundingBox()).toEqual(place);
    }
  });

  await test.step("the arrows, Home and End move the choice", async () => {
    await tabs.nth(2).press("Home");
    await shows(0);
    await expect(tabs.nth(0)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await shows(1);
    await page.keyboard.press("End");
    await shows(2);
    await page.keyboard.press("ArrowRight");
    await shows(0);
  });

  await test.step("a tab counts its files", async () => {
    await page.locator("#upload-maps").setInputFiles([png("a_2p.png"), png("b_3p.png")]);
    await page.locator("#upload-art").setInputFiles(png("c.png"));
    await expect(tabs).toHaveText(["Maps (2)", "Header image", "Art (1)"]);
  });

  await test.step("the header's button opens the tab last used", async () => {
    await tabs.nth(2).click();
    await done.click();
    await expect(page.locator("#upload-open")).toBeFocused();
    await page.locator("#upload-open").click();
    await shows(2);
  });

  expect(errors).toEqual([]);
});

test("a double-click on an uploaded map opens its card, also of a map that cannot be dragged", async ({ app }) => {
  const { page, errors } = app;
  await page.setViewportSize({ width: 1280, height: 600 });
  await enterWorkspace(page);
  await page.locator("#upload-open").click();
  await page.locator("#upload-maps").setInputFiles([png("a_2p.png"), png("b_3p.png"), png("c_4p.png")]);
  await page.locator("#upload-panel-tab-art").click();
  await page.locator("#upload-done").click();

  const dragged = `${SLUG}_4p.png`;
  const fixed = `${SLUG}_3p.png`;
  await placeMaps(page, [
    { name: dragged, top: 180 },
    { name: fixed, top: 240 },
    { name: "mystical_foreland.png", top: 300 },
  ]);
  // A map inside #if has no handle: the source cannot move it.
  await build(page, source([map(dragged, 8), `#if true [${map(fixed, 10)}]`, map("mystical_foreland.png", 12)]));
  await expect(page.locator(".map-handle")).toHaveCount(2);

  const dialog = page.locator("#upload-dialog");
  const card = (layout: number) => dialog.locator(`.upload-map[data-index="${layout - 1}"]`);
  const opened = async (layout: number) => {
    await expect(dialog).toBeVisible();
    await expect(page.locator("#upload-panel-tab-maps")).toHaveAttribute("aria-selected", "true");
    await expect(card(layout)).toBeFocused();
    await expect(card(layout)).toHaveAttribute("data-marked", "true");
    await expect(card(layout)).toBeInViewport({ ratio: 0.9 });
    await expect(dialog.locator("[data-marked]")).toHaveCount(1);
  };

  await test.step("by its handle", async () => {
    await page.locator(".map-handle").first().dblclick();
    await opened(3);
    await page.locator("#upload-done").click();
  });

  await test.step("by the page, where there is no handle", async () => {
    await doubleClick(page, middle(240));
    await opened(2);
    await page.locator("#upload-done").click();
  });

  await test.step("the header's button marks nothing", async () => {
    await page.locator("#upload-open").click();
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("[data-marked]")).toHaveCount(0);
    await page.locator("#upload-done").click();
  });

  await test.step("a map of the book has a card of its own", async () => {
    await page.locator(".map-handle").nth(1).dblclick();
    const book = dialog.locator('.upload-book-map[data-map="mystical_foreland.png"]');
    await expect(book).toBeFocused();
    await expect(book).toHaveAttribute("data-marked", "true");
    await expect(book).toBeInViewport({ ratio: 0.9 });
    await expect(dialog.locator("[data-marked]")).toHaveCount(1);
    await page.locator("#upload-done").click();
  });

  await test.step("a name that is neither goes to its line in the source", async () => {
    await placeMaps(page, [{ name: "nowhere.png", top: 180 }]);
    await build(page, source([map("nowhere.png", 8)]));
    await page.locator(".map-handle").first().dblclick();
    await expect.poll(async () => (await editorCursor(page)).line).toBe(2);
    await expect(dialog).toBeHidden();
  });

  expect(errors).toEqual([]);
});

test("a double-click on the header picture opens its card", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await placeMaps(page, []);
  await build(page, source([]));
  const dialog = page.locator("#upload-dialog");
  const canvas = page.locator("#pdf-body canvas.pdf-page").first();
  const opened = async (card: string) => {
    await expect(dialog).toBeVisible();
    await expect(page.locator("#upload-panel-tab-header")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(card)).toBeFocused();
    await expect(page.locator(card)).toHaveAttribute("data-marked", "true");
    await page.locator("#upload-done").click();
    await expect(dialog).toBeHidden();
  };

  await test.step("the pointer says so over the picture only", async () => {
    await canvas.hover({ position: await onPage(page, HEADER) });
    await expect(canvas).toHaveAttribute("title", "Double-click to change the header image");
    await expect(canvas).toHaveCSS("cursor", "pointer");
    await canvas.hover({ position: await onPage(page, BANNER) });
    await expect(canvas).toHaveAttribute("title", "");
  });

  await test.step("a picture of the book", async () => {
    await doubleClick(page, HEADER);
    await opened("#upload-header-picked");
  });

  await test.step("an upload", async () => {
    await page.locator("#upload-open").click();
    await page.locator("#upload-header").setInputFiles(png("cover.png"));
    await page.locator("#upload-done").click();
    await build(page, source([]).replace("images/spells/bless.png", `images/${SLUG}.png`));
    await doubleClick(page, HEADER);
    await opened("#upload-header-card");
  });

  await test.step("the rest of the banner does not open the dialog", async () => {
    await doubleClick(page, BANNER);
    await expect(dialog).toBeHidden();
  });

  expect(errors).toEqual([]);
});

test("a double-click on the wizard's preview opens nothing", async ({ app }) => {
  const { page, errors } = app;
  await openCreate(page);
  await page.locator("#start-wizard").click();
  await expect(page.locator("#status-text")).toHaveText("Preview up to date.");
  const canvas = page.locator("#pdf-body canvas.pdf-page").first();
  await canvas.hover({ position: await onPage(page, HEADER) });
  await expect(canvas).not.toHaveCSS("cursor", "pointer");
  await doubleClick(page, HEADER);
  await expect(page.locator("#upload-dialog")).toBeHidden();
  expect(errors).toEqual([]);
});
