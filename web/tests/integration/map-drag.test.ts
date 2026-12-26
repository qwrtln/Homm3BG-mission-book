// Tier 2. Dragging the maps on the PDF: a drop writes the source, and the next
// build shows it. The stub compiler reads the maps' places from the source, as
// lib/book.typ reports them, so a test sees the way round.

import type { Locator, Page } from "@playwright/test";

import { editorText, setEditorText } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, test } from "./fixtures.ts";
import { enterWorkspace, failCompiles, holdCompiles } from "./workspace.ts";

const CM = 72 / 2.54;
/** The stub's pages are this wide, in points. */
const PAGE_WIDTH = 297;

const maps = (page: Page) => page.locator(".map-handle:not(.map-caption)");
const captions = (page: Page) => page.locator(".map-caption");

/** Answers every compile with the stub's PDF and the maps the source pins, each half as high as wide. */
async function placeMapsFromSource(page: Page): Promise<void> {
  await page.evaluate((cm: number) => {
    globalThis.__stubCompileResult = (options) => {
      const scenario = `${options.inputs.scenario}.typ`;
      const source = String(options.files.find((file) => file.path === scenario)?.content ?? "");
      const pinned = /#map\("([^"]+)", width: ([\d.]+)cm, at: \(([\d.]+)cm, ([\d.]+)cm\)\)(?:\[([^\]]*)\])?/g;
      const maps = [...source.matchAll(pinned)].map((found) => {
        const [width, x, y] = found.slice(2, 5).map((value) => Number(value) * cm);
        const box = { left: x - width / 2, top: y - width / 4, width, height: width / 2 };
        const label = /#caption-at\((-?[\d.]+)%, (-?[\d.]+)%/.exec(found[5] ?? "");
        const captions = label
          ? [
              {
                own: false,
                left: box.left + (Number(label[1]) / 100) * box.width - 20,
                top: box.top + (Number(label[2]) / 100) * box.height - 5,
                width: 40,
                height: 10,
              },
            ]
          : [];
        return { name: found[1], page: source.slice(0, found.index).split("#pagebreak()").length, ...box, captions };
      });
      return { pdf: new Uint8Array(globalThis.__stubPdfBytes), diagnostics: [], maps };
    };
  }, CM);
}

/** Puts a source in the editor and waits for its maps on the pages. */
async function buildSource(page: Page, source: string, count: number): Promise<void> {
  await setEditorText(page, source);
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  await expect(maps(page)).toHaveCount(count);
}

/** Pixels per centimetre on the shown pages. */
async function scale(page: Page): Promise<number> {
  const box = await page.locator("#pdf-body canvas.pdf-page").first().boundingBox();
  if (!box) throw new Error("No page is shown.");
  return (box.width / PAGE_WIDTH) * CM;
}

/** Drags from a spot of an element, a part of its width and height, by centimetres on the page. */
async function dragBy(page: Page, from: Locator, spot: [number, number], right: number, down: number): Promise<void> {
  const cm = await scale(page);
  await from.scrollIntoViewIfNeeded();
  const box = await from.boundingBox();
  if (!box) throw new Error("Nothing to drag.");
  const [x, y] = [box.x + box.width * spot[0], box.y + box.height * spot[1]];
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Alt keeps the column edges from pulling: the numbers are the test's own.
  await page.keyboard.down("Alt");
  await page.mouse.move(x + right * cm, y + down * cm, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up("Alt");
}

/** The numbers of the n-th #map: width, x, y. */
async function numbers(page: Page, index = 0): Promise<number[]> {
  const found = [...(await editorText(page)).matchAll(/width: ([\d.]+)cm, at: \(([\d.]+)cm, ([\d.]+)cm\)/g)][index];
  return found.slice(1, 4).map(Number);
}

test("a drag writes the map's place, its size or its caption, and one undo takes it back", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await placeMapsFromSource(page);
  const source = '#map("a.png", width: 4cm, at: (4cm, 4cm))[\n  #caption-at(50%, 130%)[ONE]\n]\n';
  await buildSource(page, source, 1);
  await expect(captions(page)).toHaveCount(1);

  await test.step("the map moves, and its caption keeps its place on it", async () => {
    await dragBy(page, maps(page), [0.5, 0.5], 2, 3);
    await expect.poll(async () => (await numbers(page))[1]).toBeCloseTo(6, 0);
    const [width, , y] = await numbers(page);
    expect(width).toBe(4);
    expect(y).toBeCloseTo(7, 0);
    expect(await editorText(page)).toContain("#caption-at(50%, 130%)");
    await expect(maps(page)).toHaveCount(1);
    await page.evaluate(() => window.__editor?.undo());
    expect(await editorText(page)).toBe(source);
    await buildSource(page, source, 1);
  });

  await test.step("a corner resizes it and leaves the opposite corner alone", async () => {
    await dragBy(page, maps(page).locator(".map-corner-se"), [0.5, 0.5], 2, 1);
    await expect.poll(async () => (await numbers(page))[0]).toBeCloseTo(6, 0);
    const [width, x, y] = await numbers(page);
    expect(x - width / 2).toBeCloseTo(2, 1);
    expect(y - width / 4).toBeCloseTo(3, 1);
    await buildSource(page, source, 1);
  });

  await test.step("the caption moves without the map", async () => {
    await dragBy(page, captions(page), [0.5, 0.5], 1, 1);
    await expect.poll(() => editorText(page)).not.toContain("50%, 130%");
    expect(await numbers(page)).toEqual([4, 4, 4]);
    const place = /#caption-at\(([\d.]+)%, ([\d.]+)%\)/.exec(await editorText(page));
    expect(Number(place?.[1]) / 100).toBeCloseTo(0.75, 1);
    expect(Number(place?.[2]) / 100).toBeCloseTo(1.8, 1);
  });

  expect(errors, "the page reported errors around the drags").toEqual([]);
});

test("a corner under another map's box can still be pulled", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await placeMapsFromSource(page);
  // The second map covers the first one's lower right corner.
  const source =
    '#map("a.png", width: 4cm, at: (3cm, 3cm))\n\n#map("b.png", width: 4cm, at: (6cm, 4.5cm))\n\n#map("c.png", width: 2cm, at: (3cm, 10cm))\n';
  await buildSource(page, source, 3);

  await dragBy(page, maps(page).first().locator(".map-corner-se"), [0.5, 0.5], 1, 0.5);
  await expect.poll(async () => (await numbers(page, 0))[0]).toBeCloseTo(5, 0);
  expect(await numbers(page, 1)).toEqual([4, 6, 4.5]);
  expect(errors, "the page reported errors around the drag").toEqual([]);
});

test("a map dragged to the next page goes there though its own page is gone", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await placeMapsFromSource(page);
  const rest = "Second.\n\n#pagebreak()\n\nThird.\n";
  await buildSource(page, `#map("a.png", width: 4cm, at: (4cm, 12cm))\n\n#pagebreak()\n\n${rest}`, 1);
  // Page 1 has no #pagebreak() before it, so it stays: only the map leaves.
  await dragBy(page, maps(page), [0.5, 0.5], 0, 6);
  await expect.poll(() => editorText(page)).toMatch(/^#pagebreak\(\)[\s\S]*#map\([\s\S]*#pagebreak\(\)\s+Third/);

  await buildSource(
    page,
    `First.\n\n#pagebreak()\n\n#map("a.png", width: 4cm, at: (4cm, 12cm))\n\n#pagebreak()\n\n${rest}`,
    1,
  );
  // Its page goes with it, and the map lands beside "Second.", not on the page after.
  await dragBy(page, maps(page), [0.5, 0.5], 0, 6);
  await expect
    .poll(() => editorText(page))
    .toMatch(/^First\.\s+#pagebreak\(\)[\s\S]*#map\([\s\S]*#pagebreak\(\)\s+Third/);
  expect((await editorText(page)).split("#pagebreak()")).toHaveLength(3);
  expect(errors, "the page reported errors around the drag").toEqual([]);
});

test("a build that fails after a drop leaves the map to drag again", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await placeMapsFromSource(page);
  await buildSource(page, '#map("a.png", width: 4cm, at: (4cm, 4cm))\n', 1);
  await failCompiles(page, { line: 1, inside: "scenario" });

  await dragBy(page, maps(page), [0.5, 0.5], 1, 1);
  await expect(page.locator("#status-text")).toHaveText("Build failed.");
  await expect(page.locator(".map-ghost")).toHaveCount(0);
  await expect(maps(page)).toHaveCount(1);
  expect(errors, "the page reported errors around the failed build").toEqual([]);
});

test("a map dropped while a build runs stays where it was dropped", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await placeMapsFromSource(page);
  const source = '#map("a.png", width: 4cm, at: (4cm, 4cm))\n';
  await buildSource(page, source, 1);
  const release = await holdCompiles(page);
  await setEditorText(page, `${source}\nMore.\n`);
  await page.locator("#build").click();
  await expect(page.locator("#build")).toHaveText("Stop");

  await dragBy(page, maps(page), [0.5, 0.5], 2, 3);
  await expect.poll(async () => (await numbers(page))[1]).toBeCloseTo(6, 0);
  // No old handles come back while the builds wait.
  await expect(page.locator(".map-ghost")).toHaveCount(1);
  await expect(maps(page)).toHaveCount(0);

  await release();
  await expect(maps(page)).toHaveCount(1);
  await expect(page.locator(".map-ghost")).toHaveCount(0);
  const cm = await scale(page);
  const sheet = await page.locator("#pdf-body canvas.pdf-page").first().boundingBox();
  const map = await maps(page).boundingBox();
  if (!sheet || !map) throw new Error("No map is shown.");
  expect((map.x + map.width / 2 - sheet.x) / cm).toBeCloseTo(6, 0);
  expect(errors, "the page reported errors around the drop").toEqual([]);
});
