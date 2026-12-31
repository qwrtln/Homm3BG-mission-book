// Tier 2. A card for each of the book's maps a scenario names, and the two ways
// to make one the scenario's own: a copy drawn in the map editor, whose stand-in
// is below, or a PNG of the contributor's.

import type { Page } from "@playwright/test";

import { MAP_EDITOR_URL } from "../../app/modules/config.ts";
import { editorText, setEditorText } from "../helpers/editor.ts";
import { expect, test } from "./fixtures.ts";
import { enterWorkspace } from "./workspace.ts";

const SLUG = "tier_two_probe";
/** Has a saved layout in assets/map-files/. */
const BOOK = "mystical_foreland.png";
/** Has none. */
const BARE = "the_fractured_kingdoms.png";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const png = (name: string) => ({ name, mimeType: "image/png", buffer: PIXEL });

/** Says "ready", shows what it was told to load and answers an export. */
const FAKE_EDITOR = `<!doctype html>
<output id="loaded"></output>
<script>
  const post = (message) => parent.postMessage({ source: "homm3-map-editor", ...message }, "*");
  addEventListener("message", (event) => {
    if (event.data.type === "load") {
      document.getElementById("loaded").textContent = event.data.map;
      post({ type: "state", dirty: false, empty: event.data.map === "" });
    }
    if (event.data.type === "export") {
      const canvas = document.createElement("canvas");
      canvas.width = event.data.maxWidth;
      canvas.height = 1000;
      canvas.toBlob(async (blob) => post({ type: "map", png: await blob.arrayBuffer(), map: "bmV3" }));
    }
  });
  post({ type: "ready" });
</script>`;

const source = [
  '#scenario(title: [A], image: "images/spells/bless.png")',
  "",
  `// #map("${BOOK}")`,
  `#map("${BOOK}", width: 15cm, at: (10cm, 14cm), caption: [MAP])[`,
  "  #tag(10%, 20%)[Here]",
  "]",
  `#map("${BOOK}", width: 4cm)`,
  `#map("${BARE}", width: 4cm)`,
  "",
].join("\n");

const switched = (name: string) => source.replaceAll(`\n#map("${BOOK}"`, `\n#map("${name}"`);

const staged = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...(globalThis.__state?.uploadedFiles.keys() ?? [])].filter((path) => path.startsWith("assets/map")).sort(),
  );

const card = (page: Page, name: string) => page.locator(`.upload-book-map[data-map="${name}"]`);

async function open(page: Page): Promise<void> {
  await enterWorkspace(page);
  await setEditorText(page, source);
  await page.locator("#upload-open").click();
}

test("the book's maps have cards, and a copy of one takes its place", async ({ app }) => {
  const { page, errors } = app;
  await page.route(`${MAP_EDITOR_URL}**`, (route) => route.fulfill({ contentType: "text/html", body: FAKE_EDITOR }));
  await open(page);
  const dialog = page.locator("#upload-dialog");
  const loaded = page.frameLocator("#map-editor-frame").locator("#loaded");

  await test.step("a card each, with no way to rename or remove it", async () => {
    await expect(page.locator(".upload-book-map")).toHaveCount(2);
    await expect(card(page, BOOK)).toContainText("Book map");
    await expect(card(page, BOOK).locator("img")).toHaveAttribute("src", `../repo/assets/maps/${BOOK}`);
    await expect(card(page, BOOK).locator("input:not([type=file]), .upload-remove")).toHaveCount(0);
    await expect(page.locator("#upload-panel-tab-maps")).toHaveText("Maps");
  });

  await test.step("without a saved layout there is nothing to edit", async () => {
    await expect(card(page, BARE).getByRole("button", { name: /Edit this map/ })).toHaveCount(0);
    await expect(card(page, BARE)).toContainText("No saved layout");
    await expect(card(page, BARE).getByRole("button", { name: /Replace with a PNG/ })).toBeEnabled();
  });

  await test.step("a layout that does not load changes nothing", async () => {
    await page.route("**/repo/assets/map-files/**", (route) => route.fulfill({ status: 404, body: "" }));
    await card(page, BOOK)
      .getByRole("button", { name: /Edit this map/ })
      .click();
    await expect(page.locator("#toast")).toContainText("could not be loaded");
    await expect(page.locator("#map-editor-dialog")).toBeHidden();
    await page.unroute("**/repo/assets/map-files/**");
  });

  await test.step("closing the map editor changes nothing", async () => {
    await card(page, BOOK)
      .getByRole("button", { name: /Edit this map/ })
      .click();
    await expect(loaded).toHaveText(/^[A-Za-z0-9+/]+={0,2}$/);
    await page.locator("#map-editor-cancel").click();
    await expect(page.locator("#map-editor-dialog")).toBeHidden();
    expect(await editorText(page)).toBe(source);
    expect(await staged(page)).toEqual([]);
  });

  await test.step("using the copy stages it and switches every command", async () => {
    await card(page, BOOK)
      .getByRole("button", { name: /Edit this map/ })
      .click();
    await expect(loaded).not.toHaveText("");
    await page.locator("#map-editor-use").click();
    await expect(dialog).toBeHidden();
    expect(await editorText(page)).toBe(switched(`${SLUG}.png`));
    expect(await staged(page)).toEqual([`assets/map-files/${SLUG}.map`, `assets/maps/${SLUG}.png`]);
    await expect(page.locator("#toast")).toContainText("labels");
  });

  await test.step("Undo takes the switch back in one step", async () => {
    await page.locator("#toast button").click();
    expect(await editorText(page)).toBe(source);
  });

  await test.step("a rename afterwards is followed by the source", async () => {
    await setEditorText(page, switched(`${SLUG}.png`));
    await page.locator("#upload-open").click();
    await expect(card(page, BOOK)).toHaveCount(0);
    const row = page.locator("#upload-maps-names .upload-map");
    await row.locator(".upload-rename").fill("renamed");
    await row.locator(".upload-rename").blur();
    expect(await editorText(page)).toBe(switched("renamed.png"));
  });

  expect(errors.filter((error) => !error.includes("404"))).toEqual([]);
});

test("a PNG of one's own takes a book map's place, up to the limit", async ({ app }) => {
  const { page, errors } = app;
  await open(page);

  await test.step("the new file is named after the scenario, and follows its player counts", async () => {
    await card(page, BARE).locator("input[type=file]").setInputFiles(png("anything.png"));
    await expect(page.locator("#upload-dialog")).toBeHidden();
    expect(await editorText(page)).toBe(source.replace(`#map("${BARE}"`, `#map("${SLUG}.png"`));
    expect(await staged(page)).toEqual([`assets/maps/${SLUG}.png`]);
    await expect(page.locator("#toast")).not.toContainText("labels");

    await page.locator("#upload-open").click();
    await page.locator("#upload-maps-names .upload-map").getByRole("checkbox", { name: "3", exact: true }).check();
    expect(await editorText(page)).toContain(`#map("${SLUG}_3p.png"`);
  });

  await test.step("a full list disables both buttons and says why", async () => {
    await page.locator("#upload-maps").setInputFiles([1, 2, 3, 4, 5].map((n) => png(`m_${n}p.png`)));
    await expect(card(page, BOOK).getByRole("button", { name: /Edit this map/ })).toBeDisabled();
    await expect(card(page, BOOK).getByRole("button", { name: /Replace with a PNG/ })).toBeDisabled();
    await expect(card(page, BOOK)).toContainText("limit");
  });

  expect(errors).toEqual([]);
});
