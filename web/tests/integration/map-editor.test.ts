// Draw a map: the map editor in a sandboxed frame. The real editor is never
// loaded. A small page that speaks its protocol stands in for it.

import type { FrameLocator, Page } from "@playwright/test";

import { MAP_EDITOR_URL } from "../../app/modules/upload-panel.ts";
import { expect, test } from "./fixtures.ts";
import { enterWorkspace } from "./workspace.ts";

const EDITOR = `${MAP_EDITOR_URL}**`;

/**
 * Says "ready", shows what it was told to load, "draws" on a button and answers
 * an export with a real PNG. The save string it answers with names the one it
 * loaded, so a test can tell which drawing it got back.
 */
const FAKE_EDITOR = `<!doctype html>
<button type="button" id="draw">Draw</button>
<output id="loaded"></output>
<script>
  const post = (message) => parent.postMessage({ source: "homm3-map-editor", ...message }, "*");
  const loaded = document.getElementById("loaded");
  let map = null;
  addEventListener("message", (event) => {
    if (event.data.type === "load") {
      map = event.data.map;
      loaded.textContent = "loaded [" + map + "]";
      post({ type: "state", dirty: false, empty: map === "" });
    }
    if (event.data.type === "export") {
      const canvas = document.createElement("canvas");
      canvas.width = event.data.maxWidth;
      canvas.height = 1000;
      canvas.getContext("2d").fillRect(0, 0, 100, 100);
      canvas.toBlob(async (blob) => post({ type: "map", png: await blob.arrayBuffer(), map: btoa("drawn over " + map) }));
    }
  });
  document.getElementById("draw").addEventListener("click", () => post({ type: "state", dirty: true, empty: false }));
  post({ type: "ready" });
</script>`;

const drawn = (over: string): string => Buffer.from(`drawn over ${over}`).toString("base64");

async function serveEditor(page: Page, body: string = FAKE_EDITOR): Promise<void> {
  await page.route(EDITOR, (route) => route.fulfill({ contentType: "text/html", body }));
}

const editor = (page: Page): FrameLocator => page.frameLocator("#map-editor-frame");

/** Waits for the editor's load, draws and takes the map. */
async function drawAndUse(page: Page, expected = ""): Promise<void> {
  await expect(editor(page).locator("#loaded")).toHaveText(`loaded [${expected}]`);
  await editor(page).locator("#draw").click();
  await page.locator("#map-editor-use").click();
  await expect(page.locator("#map-editor-dialog")).toBeHidden();
  await expect(page.locator("#map-editor-frame")).toHaveCount(0);
}

/** The staged maps and save strings, by path. */
function stagedMapFiles(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...(globalThis.__state?.uploadedFiles.keys() ?? [])].filter((path) => path.startsWith("assets/map")).sort(),
  );
}

function stagedText(page: Page, path: string): Promise<string> {
  return page.evaluate((p) => new TextDecoder().decode(globalThis.__state?.uploadedFiles.get(p)), path);
}

test("a drawn map becomes a layout, and Edit map updates it in place", async ({ app }) => {
  const { page, errors } = app;
  await serveEditor(page);
  await enterWorkspace(page);
  await page.locator("#upload-open").click();
  const rows = page.locator("#upload-maps-names .upload-map");

  await test.step("drawing is the first choice: focused when the dialog opens", async () => {
    await expect(page.locator("#upload-maps-draw")).toBeFocused();
    await expect(page.locator("#upload-maps-draw")).toHaveText("Draw a map");
  });

  await test.step("drawing adds a layout with its image and .map file", async () => {
    await page.locator("#upload-maps-draw").click();
    await expect(page.locator("#map-editor-dialog")).toBeVisible();
    const sandbox = await page.locator("#map-editor-frame").getAttribute("sandbox");
    expect(sandbox).toContain("allow-scripts");
    expect(sandbox).not.toContain("allow-same-origin");
    await expect(page.locator("#map-editor-frame")).toHaveAttribute("src", /\?embed=http%3A%2F%2F127\.0\.0\.1%3A\d+$/);
    await expect(page.locator("#map-editor-use")).toBeDisabled(); // nothing drawn yet
    await drawAndUse(page);

    await expect(rows).toHaveCount(1);
    await expect(rows.locator(".orig-name")).toHaveText("map-editor.png");
    await expect(page.locator("#upload-maps-draw")).toHaveText("Draw another map");
    await expect(page.locator("#upload-dialog")).toBeVisible();
    const paths = await stagedMapFiles(page);
    expect(paths).toEqual([expect.stringMatching(/\.map$/), expect.stringMatching(/\.png$/)]);
    expect(await stagedText(page, paths[0])).toBe(`${drawn("")}\n`);
  });

  await test.step("Edit map sends the stored string and keeps the name and player counts", async () => {
    await rows.getByRole("checkbox", { name: "2", exact: true }).check();
    await rows.locator(".upload-rename").fill("kept_name");
    await rows.getByRole("button", { name: "Edit layout 1 in the map editor" }).click();
    await drawAndUse(page, drawn(""));

    await expect(rows).toHaveCount(1);
    await expect(rows.locator(".upload-rename")).toHaveValue("kept_name.png");
    await expect(rows.getByRole("checkbox", { name: "2", exact: true })).toBeChecked();
    expect(await stagedMapFiles(page)).toEqual(["assets/map-files/kept_name.map", "assets/maps/kept_name.png"]);
    expect(await stagedText(page, "assets/map-files/kept_name.map")).toBe(`${drawn(drawn(""))}\n`);
  });

  expect(errors, "the page reported errors while drawing a map").toEqual([]);
});

test("unsaved work is confirmed, and only the frame is listened to", async ({ app }) => {
  const { page, errors } = app;
  await serveEditor(page);
  await enterWorkspace(page);
  await page.locator("#upload-open").click();
  await page.locator("#upload-maps-draw").click();
  const loaded = editor(page).locator("#loaded");
  await expect(loaded).toHaveText("loaded []");

  await test.step("a message from the page itself is ignored", async () => {
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          addEventListener("message", () => resolve(), { once: true });
          postMessage({ source: "homm3-map-editor", type: "state", dirty: true, empty: false }, "*");
        }),
    );
    await expect(page.locator("#map-editor-use")).toBeDisabled();
  });

  await test.step("closing with changes asks, and Cancel there keeps the frame", async () => {
    await editor(page).locator("#draw").click();
    await expect(page.locator("#map-editor-use")).toBeEnabled();
    await page.locator("#map-editor-cancel").press("Escape");
    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await page.locator("#confirm-cancel").click();
    await expect(page.locator("#confirm-dialog")).toBeHidden();
    await expect(page.locator("#map-editor-dialog")).toBeVisible();
    await expect(loaded).toHaveText("loaded []");
  });

  await test.step("a close request without a key asks too, and a forced close reopens", async () => {
    const dialog = page.locator("#map-editor-dialog");
    await dialog.evaluate((element: HTMLDialogElement) => element.requestClose());
    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await page.locator("#confirm-cancel").click();
    await dialog.evaluate(
      (element: HTMLDialogElement) =>
        new Promise<void>((resolve) => {
          element.addEventListener("close", () => resolve(), { once: true });
          element.close();
        }),
    );
    await expect(dialog).toBeVisible();
    await expect(loaded).toHaveText("loaded []");
  });

  await test.step("confirming closes and adds nothing", async () => {
    await page.locator("#map-editor-cancel").click();
    await page.locator("#confirm-ok").click();
    await expect(page.locator("#map-editor-dialog")).toBeHidden();
    await expect(page.locator("#map-editor-frame")).toHaveCount(0);
    await expect(page.locator("#upload-dialog")).toBeVisible();
    expect(await stagedMapFiles(page)).toEqual([]);
  });

  expect(errors, "the page reported errors while closing the map editor").toEqual([]);
});

test("the wizard's Draw a map adds a layout", async ({ app }) => {
  const { page, errors } = app;
  await serveEditor(page);
  await page.locator("#start-wizard").click();
  await page.locator("#wizard-name").fill("Drawn Map");
  await page.locator("#wizard-category").getByLabel("Clash").check();
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-next").click(); // Skip the lore
  await page.locator("#wizard-rounds button[data-value='12']").click();
  const maps = page.locator("#wizard-pane-maps");
  for (const pane of ["resources", "units", "buildings", "pool", "map", "conditions", "events", "rules"]) {
    await page.locator("#wizard-next").click();
    await expect(page.locator(`#wizard-pane-${pane}`)).toBeVisible();
    if (pane === "units") await page.locator("#wizard-units").fill("");
  }
  await page.locator("#wizard-next").click();
  await expect(maps).toBeVisible();

  await page.locator("#wizard-maps-draw").click();
  await drawAndUse(page);
  await expect(maps.locator(".upload-map")).toHaveCount(1);
  await expect(maps.getByRole("button", { name: "Edit layout 1 in the map editor" })).toBeVisible();

  expect(errors, "the page reported errors drawing a map in the wizard").toEqual([]);
});

test.describe("on a controlled clock", () => {
  // Installed before the app loads, so the load timeout is the clock's.
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  test("a frame that never says ready shows the timeout text", async ({ app }) => {
    const { page, errors } = app;
    await serveEditor(page, "<!doctype html><p>silent</p>");
    await enterWorkspace(page);
    await page.locator("#upload-open").click();
    await page.locator("#upload-maps-draw").click();
    const status = page.locator("#map-editor-status");
    await expect(status).toHaveText("Loading the map editor…");
    await page.clock.fastForward(21000);
    await expect(status).toHaveText(
      "The map editor did not load. Check your connection, or use it in a new tab and upload the image.",
    );
    await expect(status.getByRole("link", { name: "use it in a new tab" })).toHaveAttribute("target", "_blank");
    await expect(page.locator("#map-editor-use")).toBeDisabled();

    expect(errors, "the page reported errors on the load timeout").toEqual([]);
  });
});
