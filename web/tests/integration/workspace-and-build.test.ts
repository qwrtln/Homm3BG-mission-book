// Tier 2. The workspace the picker hands off to: the build path against the
// stub engine, the Build/Download state machine, the header bar and its
// overflow menu, the uploads dialog, and the theme toggle. Everything here goes through web/tests/integration/fixtures.ts,
// which installs the engine and GitHub stubs before navigating.

import type { Locator, Page } from "@playwright/test";
import { PNG_DPI } from "../../shared/page-images.ts";
import {
  appendToEditorLine,
  completionList,
  editorCursor,
  editorHasFocus,
  editorLine,
  editorLineCount,
  flashedLines,
  focusEditor,
  insertInEditor,
  markedLines,
  setEditorSelection,
  setEditorText,
} from "../helpers/editor.ts";
import { pngPixel } from "../helpers/png.ts";
import { assertValidCrc32, readZipEntries } from "../helpers/zip.ts";
import { EMPTY_PDF_TEXT, engineCalls, expect, test } from "./fixtures.ts";
import { enterWorkspace, failCompiles, holdCompiles, stopOpeningBuild } from "./workspace.ts";

// The stub engine's PDF pages (tests/stubs/typst-worker-stub.js), in
// points: the PNG export's pages must come out at PNG_DPI / 72 of this.
const STUB_PAGE_WIDTH_PT = 297;
const STUB_PAGE_HEIGHT_PT = 420;

/**
 * The red channel the stub fills page `index` (0-based) with: its content
 * stream sets `rg` to 0.2 + 0.3 * index.
 *
 * @param index
 * @returns 0 to 255
 */
function stubPageRed(index: number): number {
  return Math.round((0.2 + 0.3 * index) * 255);
}

/**
 * Starts recording #build's disabled flag, label and stop styling, and
 * #build-progress's hidden flag, every time any of them changes.
 *
 * A build against the stub engine finishes in milliseconds, so polling for
 * the mid-build state is a race. Recording the transitions and asserting over
 * the record afterwards is not.
 *
 * @param page
 */
async function recordBuildStates(page: Page): Promise<void> {
  await page.evaluate(() => {
    const build = document.getElementById("build") as HTMLButtonElement;
    const progress = document.getElementById("build-progress") as HTMLElement;
    const seen: BuildStateSnapshot[] = [];
    globalThis.__buildStates = seen;
    const snapshot = () =>
      seen.push({
        disabled: build.disabled,
        label: build.textContent,
        stop: build.classList.contains("stop"),
        progressShown: !progress.hidden,
      });
    snapshot();
    new MutationObserver(snapshot).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "disabled", "hidden"],
    });
  });
}

/**
 * @param page
 */
async function buildStates(page: Page): Promise<BuildStateSnapshot[]> {
  return page.evaluate(() => globalThis.__buildStates || []);
}

/**
 * The drawn pages in the PDF pane.
 *
 * @param page
 */
function PAGES(page: Page): Locator {
  return page.locator("#pdf-body canvas.pdf-page");
}

test("a build drives the stub engine and fills the PDF pane", async ({ app }) => {
  const { page, errors } = app;
  const build = page.locator("#build");
  const download = page.locator("#download");
  // Before a pick the whole action group is hidden, and both buttons are disabled.
  await expect(page.locator("#header-actions")).toBeHidden();
  await expect(build).toBeDisabled();
  await expect(download).toBeDisabled();

  const release = await holdCompiles(page);
  await enterWorkspace(page, { wait: false });
  await stopOpeningBuild(page, release);

  await expect(build).toBeEnabled();
  await expect(download).toBeEnabled();
  await expect(page.locator("#download-pdf")).toBeDisabled();
  await expect(page.locator("#download-png")).toBeDisabled();
  await expect(page.locator("#pdf-empty")).toHaveText(EMPTY_PDF_TEXT);

  await recordBuildStates(page);
  await build.click();

  await expect(page.locator("#status-text")).toHaveText(/^Built 3 pages in \d+(\.\d+)?s\.$/);

  const calls = await engineCalls(page);
  const compile = calls.find((call) => call.method === "Worker.compile");
  expect(
    compile,
    `the app never asked the compiler to compile; recorded calls: ${JSON.stringify(calls.map((c) => c.method))}`,
  ).toBeTruthy();
  // What build.ts passes: the book to compile, the scenario to show, and the editor's text.
  const request = compile?.args[0] as StubCompileOptions;
  expect(request.main).toMatch(/(^main|drafts)\.typ$/);
  expect(request.files.map((file) => file.path)).toContain(`${request.inputs.scenario}.typ`);

  // The pane replaced its placeholder with the pages pdf.js drew: the stub's PDF has three.
  await expect(page.locator("#pdf-empty")).toHaveCount(0);
  await expect(PAGES(page)).toHaveCount(3);
  await expect(PAGES(page).first()).toBeVisible();
  await expect(page.locator("#pdf-zoom-level")).toHaveText("Fit");
  await expect(page.locator("#error-panel")).toBeHidden();
  await expect(page.locator("#download-pdf")).toBeEnabled();
  await expect(page.locator("#download-png")).toBeEnabled();

  expect(errors, "the page reported errors while building").toEqual([]);
});

test("Build turns into an enabled Stop with the progress bar up while a build runs", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  await recordBuildStates(page);
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);

  const states = await buildStates(page);
  expect(
    states.some((s) => !s.disabled && s.label === "Stop" && s.stop && s.progressShown),
    `#build never became an enabled Stop with the progress bar up; recorded: ${JSON.stringify(states)}`,
  ).toBe(true);
  // And it came back: setBuilding(false) runs in runBuild's finally.
  expect(states[states.length - 1]).toEqual({ disabled: false, label: "Build PDF", stop: false, progressShown: false });
  await expect(page.locator("#build-progress")).toBeHidden();
  // A finished build leaves the engine running.
  expect(await callsTo(page, "Worker.terminate")).toHaveLength(0);
  expect(await callsTo(page, "Worker.init")).toHaveLength(1);

  expect(errors, "the page reported errors while building").toEqual([]);
});

/**
 * The recorded engine calls with the given method name.
 *
 * @param page
 * @param method
 */
async function callsTo(page: Page, method: string): Promise<StubEngineCall[]> {
  return (await engineCalls(page)).filter((call) => call.method === method);
}

/**
 * Which octicon #build shows before its label, and its width.
 *
 * @param page
 * @returns glyph is "play", "stop" or ""
 */
async function buildLook(page: Page): Promise<{ glyph: string; width: number }> {
  return page.locator("#build").evaluate((button) => {
    const shown = (selector: string) => {
      const icon = button.querySelector(selector);
      return icon !== null && getComputedStyle(icon).display !== "none";
    };
    return {
      glyph: shown(".build-icon") ? "play" : shown(".stop-icon") ? "stop" : "",
      width: button.getBoundingClientRect().width,
    };
  });
}

/**
 * A colour token, resolved the way the browser resolves it, so the theme
 * does not matter.
 *
 * @param page
 * @param token a custom property, e.g. "--btn-danger-bg"
 */
async function tokenColour(page: Page, token: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, token);
}

test("Stop ends a hanging compile and kills the engine, and the next build runs on a fresh one", async ({ app }) => {
  const { page, errors } = app;
  const build = page.locator("#build");
  // Widen the label past any fixed width a stylesheet might guess, as CI's
  // fonts once did: the width must be measured, not assumed.
  await page.addStyleTag({ content: "#build { letter-spacing: 0.37px; }" });
  // The hanging compile is the one opening the scenario starts.
  const release = await holdCompiles(page);
  await enterWorkspace(page, { wait: false });
  await expect.poll(async () => (await callsTo(page, "Worker.compile")).length).toBe(1);

  // Mid-compile: the button is a red, clickable Stop.
  await expect(build).toHaveText("Stop");
  await expect(build).toHaveClass(/\bstop\b/);
  await expect(build).toBeEnabled();
  // Primer's danger button, whatever the theme: neutral at rest, red text,
  // solid red under the pointer. The click left the pointer on it, so move off first.
  await page.mouse.move(0, 0);
  await expect(build).toHaveCSS("background-color", await tokenColour(page, "--btn-danger-bg"));
  await expect(build).toHaveCSS("color", await tokenColour(page, "--btn-danger-fg"));
  await build.hover();
  await expect(build).toHaveCSS("background-color", await tokenColour(page, "--btn-danger-hover-bg"));
  await expect(page.locator("#build-progress")).toBeVisible();
  // With no PDF yet to keep readable, the empty pane shows a spinner, captioned
  // with the build's current step; the label for over a PDF stays out of its way.
  await expect(page.locator("#pdf-body .spinner.big")).toBeVisible();
  await expect(page.locator("#pdf-body .empty-pdf.loading p")).toHaveText("Compiling…");
  await expect(page.locator("#build-phase")).toBeHidden();
  const busy = await buildLook(page);
  expect(busy.glyph).toBe("stop");
  // The pinned width is wider than "Stop" needs: the icon and label stay centred in it.
  const margins = await build.evaluate((button) => {
    const outer = button.getBoundingClientRect();
    const shown = [...button.children].filter((child) => getComputedStyle(child).display !== "none");
    const boxes = shown.map((child) => child.getBoundingClientRect());
    return {
      left: Math.min(...boxes.map((box) => box.left)) - outer.left,
      right: outer.right - Math.max(...boxes.map((box) => box.right)),
    };
  });
  expect(Math.abs(margins.left - margins.right), `Stop sits off centre: ${JSON.stringify(margins)}`).toBeLessThan(2);

  await build.click();

  await expect(page.locator("#status-text")).toHaveText("Build stopped.");
  await expect(build).toHaveText("Build PDF");
  // The label swap must not move the buttons beside it under the pointer.
  const idle = await buildLook(page);
  expect(idle.glyph).toBe("play");
  expect(busy.width).toBe(idle.width);
  await expect(build).not.toHaveClass(/\bstop\b/);
  await expect(build).toBeEnabled();
  await expect(page.locator("#build-progress")).toBeHidden();
  await expect(page.locator("#error-panel")).toBeHidden();
  // A stop is not a failure: the pane keeps what it showed before the build.
  await expect(page.locator("#pdf-empty")).toHaveText(EMPTY_PDF_TEXT);
  await expect(page.locator("#download-pdf")).toBeDisabled();
  await expect(page.locator("#download-png")).toBeDisabled();

  // The worker is the only way to end a compile, so it was killed, and a
  // fresh engine started warming for the next Build.
  expect(await callsTo(page, "Worker.terminate")).toHaveLength(1);
  await expect.poll(async () => (await callsTo(page, "Worker.init")).length).toBe(2);

  await release();
  await build.click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  await expect(PAGES(page)).toHaveCount(3);
  await expect(page.locator("#download-pdf")).toBeEnabled();
  await expect(page.locator("#download-png")).toBeEnabled();
  // It ran on the engine started after the stop, not on a third one.
  expect(await callsTo(page, "Worker.init")).toHaveLength(2);
  expect(await callsTo(page, "Worker.terminate")).toHaveLength(1);

  expect(errors, "the page reported errors around the stop").toEqual([]);
});

test("a compiler that breaks down is replaced, and the next build works", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await page.evaluate(() => {
    const crash = { path: "", range: "", severity: "error", message: "The compiler stopped: unreachable" };
    globalThis.__stubCompileResult = () => ({ pdf: null, diagnostics: [crash], stale: true });
  });

  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText("Build failed.");
  await expect(page.locator("#first-error")).toContainText("The compiler stopped");
  expect(await callsTo(page, "Worker.terminate")).toHaveLength(1);
  await expect.poll(async () => (await callsTo(page, "Worker.init")).length).toBe(2);

  await page.evaluate(() => {
    delete globalThis.__stubCompileResult;
  });
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  expect(await callsTo(page, "Worker.terminate")).toHaveLength(1);

  expect(errors, "the page reported errors around the breakdown").toEqual([]);
});

test("the last PDF stays readable and scrollable while the next one builds", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  const release = await holdCompiles(page);
  await page.locator("#build").click();
  await expect.poll(async () => (await callsTo(page, "Worker.compile")).length).toBe(2);
  await expect(page.locator("#build-progress")).toBeVisible();
  // The step shows on the PDF pane, where the reader looks, not only in the status bar.
  await expect(page.locator("#build-phase")).toBeVisible();
  await expect(page.locator("#build-phase")).toHaveText("Compiling…");
  const phaseBox = await page.locator("#build-phase").boundingBox();
  const paneBox = await page.locator("#pdf-pane").boundingBox();
  if (!phaseBox || !paneBox) throw new Error("the build step label or the PDF pane has no box");
  expect(phaseBox.x).toBeGreaterThanOrEqual(paneBox.x);
  expect(phaseBox.x + phaseBox.width).toBeLessThanOrEqual(paneBox.x + paneBox.width);
  expect(phaseBox.y - paneBox.y, "the build step label sits away from the pane's top").toBeLessThan(40);

  // Nothing sits over the pages: the element under their centre is the page itself.
  const first = PAGES(page).first();
  await expect(first).toBeVisible();
  const hit = await first.evaluate((canvas) => {
    const box = canvas.getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === canvas;
  });
  expect(hit, "an element covers the PDF during the build").toBe(true);
  // The pages are not dimmed either.
  await expect(page.locator("#pdf-body")).toHaveCSS("filter", "none");
  await expect(page.locator("#pdf-body")).toHaveCSS("opacity", "1");
  // And the wheel still scrolls them.
  await first.hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.locator("#pdf-body").evaluate((body) => body.scrollTop)).toBeGreaterThan(0);

  await release();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  await expect(page.locator("#build-progress")).toBeHidden();
  await expect(page.locator("#build-phase")).toBeHidden();

  expect(errors, "the page reported errors while rebuilding").toEqual([]);
});

test("a rebuild keeps the page and the zoom the reader was at", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  const body = page.locator("#pdf-body");
  const fitWidth = await PAGES(page)
    .first()
    .evaluate((canvas) => canvas.getBoundingClientRect().width);
  await page.locator("#pdf-zoom-in").click();
  await expect(page.locator("#pdf-zoom-level")).toHaveText("125%");
  await expect
    .poll(() =>
      PAGES(page)
        .first()
        .evaluate((canvas) => canvas.getBoundingClientRect().width),
    )
    .toBeCloseTo(fitWidth * 1.25, -1);

  // A third of the way down page 2, measured from the pane's top edge.
  await body.evaluate((pane) => {
    const second = pane.querySelectorAll("canvas.pdf-page")[1] as HTMLElement;
    pane.scrollTop = second.offsetTop + second.offsetHeight / 3;
  });
  // Page 2's top relative to the pane's top edge.
  const secondPageTop = (): Promise<number> =>
    body.evaluate(
      (pane) =>
        pane.querySelectorAll("canvas.pdf-page")[1].getBoundingClientRect().top - pane.getBoundingClientRect().top,
    );
  const before = await secondPageTop();
  expect(before).toBeLessThan(0);

  // Mark the pages drawn now, to see the rebuild replace them.
  await PAGES(page).evaluateAll((canvases) => {
    for (const canvas of canvases) canvas.dataset.old = "";
  });
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  await expect(page.locator("#pdf-body canvas[data-old]")).toHaveCount(0);
  await expect(PAGES(page)).toHaveCount(3);

  await expect(page.locator("#pdf-zoom-level")).toHaveText("125%");
  expect(
    await PAGES(page)
      .first()
      .evaluate((canvas) => canvas.getBoundingClientRect().width),
  ).toBeCloseTo(fitWidth * 1.25, -1);
  expect(Math.abs((await secondPageTop()) - before)).toBeLessThan(2);

  // "Fit to width" puts the zoom back, and zoom out stops at its last step.
  await page.locator("#pdf-zoom-level").click();
  await expect(page.locator("#pdf-zoom-level")).toHaveText("Fit");
  for (let i = 0; i < 3; i += 1) await page.locator("#pdf-zoom-out").click();
  await expect(page.locator("#pdf-zoom-level")).toHaveText("50%");
  await expect(page.locator("#pdf-zoom-out")).toBeDisabled();

  expect(errors, "the page reported errors around the rebuild").toEqual([]);
});

test("rebuilds share one pdf.js worker, and every page is drawn anew", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await page.evaluate(() => {
    const Real = globalThis.Worker;
    const started: string[] = [];
    Object.assign(globalThis, { __workersStarted: started });
    globalThis.Worker = function Worker(url: string | URL, options?: WorkerOptions) {
      started.push(String(url));
      return new Real(url, options);
    } as unknown as typeof Worker;
  });

  for (let round = 0; round < 3; round += 1) {
    await PAGES(page).evaluateAll((canvases) => {
      for (const canvas of canvases) canvas.dataset.old = "";
    });
    await page.locator("#build").click();
    await expect(page.locator("#status-text")).toHaveText(/^Built 3 pages/);
    await expect(page.locator("#pdf-body canvas[data-old]")).toHaveCount(0);
    // The page's rectangle, not a blank sheet, also on the pages below the view.
    await expect
      .poll(() =>
        PAGES(page).evaluateAll((canvases) =>
          (canvases as HTMLCanvasElement[]).map((canvas) => {
            const middle = canvas.getContext("2d")?.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data;
            return middle ? middle[2] : null;
          }),
        ),
      )
      .toEqual([204, 204, 204]);
  }

  const started = await page.evaluate(() => (globalThis as unknown as { __workersStarted: string[] }).__workersStarted);
  // The pane's one worker started with the opening build's PDF.
  expect(started, "a rebuild started a pdf.js worker of its own").toHaveLength(0);
  expect(errors, "the page reported errors around the rebuilds").toEqual([]);
});

/** A word on a test page, in points from the page's left edge and top. */
interface Word {
  str: string;
  x: number;
  y: number;
}

/**
 * Makes every compile answer with a PDF holding these words, 10pt Helvetica,
 * on pages of the stub's size.
 *
 * @param page
 * @param pages the words of each page
 */
async function compileToText(page: Page, pages: Word[][]): Promise<void> {
  await page.evaluate(
    ({ pages, width, height }) => {
      const kids = pages.map((_, i) => `${4 + 2 * i} 0 R`).join(" ");
      const objects = [
        "<</Type/Catalog/Pages 2 0 R>>",
        `<</Type/Pages/Kids[${kids}]/Count ${pages.length}>>`,
        "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>",
        ...pages.flatMap((words, i) => {
          const content = words.map(({ str, x, y }) => `BT /F 10 Tf ${x} ${height - y} Td (${str}) Tj ET`).join("\n");
          return [
            `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${width} ${height}]/Resources<</Font<</F 3 0 R>>>>/Contents ${5 + 2 * i} 0 R>>`,
            `<</Length ${content.length}>>stream\n${content}\nendstream`,
          ];
        }),
      ];
      const body = objects.map((object, i) => `${i + 1} 0 obj${object}\nendobj`).join("\n");
      const pdf = new TextEncoder().encode(`%PDF-1.4\n${body}\ntrailer<</Root 1 0 R>>\n%%EOF\n`);
      globalThis.__stubCompileResult = () => ({ pdf: pdf.slice(), diagnostics: [] });
    },
    { pages, width: STUB_PAGE_WIDTH_PT, height: STUB_PAGE_HEIGHT_PT },
  );
}

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("a rebuild moves the viewer to a change out of view, and leaves it alone otherwise", async ({ app }) => {
    const { page, errors } = app;
    const words = (first: string, last: string): Word[][] => [
      [{ str: `Start ${first}`, x: 40, y: 60 }],
      [{ str: "Middle", x: 40, y: 200 }],
      [{ str: "Middle again", x: 40, y: 200 }],
      [{ str: `End ${last}`, x: 40, y: 300 }],
    ];
    const body = page.locator("#pdf-body");
    const scrollTop = () => body.evaluate((element) => element.scrollTop);
    const rebuild = async (pages: Word[][]) => {
      await compileToText(page, pages);
      await page.evaluate(() => {
        for (const canvas of document.querySelectorAll<HTMLElement>("#pdf-body canvas")) canvas.dataset.old = "";
      });
      await page.locator("#build").click();
      await expect(page.locator("#pdf-body canvas[data-old]")).toHaveCount(0);
    };
    await compileToText(page, words("one", "one"));
    await enterWorkspace(page, { wait: false });
    await expect(page.locator("#status-text")).toHaveText(/^Built 4 pages/);
    await expect(PAGES(page)).toHaveCount(4);

    // The reader is on the last page and the first one changes.
    await body.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    expect(await scrollTop()).toBeGreaterThan(500);
    await rebuild(words("two", "one"));
    await expect(page.locator("#pdf-body .pdf-change")).toBeInViewport();
    expect(await scrollTop()).toBeLessThan(100);

    // A change that shows already moves nothing, and neither does a rebuild with none.
    await body.evaluate((element) => element.scrollTo(0, 20));
    await rebuild(words("three", "one"));
    expect(await scrollTop()).toBe(20);
    await rebuild(words("three", "one"));
    expect(await scrollTop()).toBe(20);

    // And down again to the last page.
    await rebuild(words("three", "two"));
    await expect(page.locator("#pdf-body .pdf-change")).toBeInViewport();
    expect(await scrollTop()).toBeGreaterThan(500);
    expect(errors).toEqual([]);
  });

  test("zoomed in, a rebuild also moves the viewer sideways to a change, only as far as needed", async ({ app }) => {
    const { page, errors } = app;
    // Two columns on one page: both lines are in view vertically.
    const words = (left: string, right: string): Word[][] => [
      [
        { str: `Left ${left}`, x: 20, y: 60 },
        { str: `Right ${right}`, x: 220, y: 60 },
      ],
    ];
    const body = page.locator("#pdf-body");
    const scrollLeft = () => body.evaluate((element) => element.scrollLeft);
    const rebuild = async (pages: Word[][]) => {
      await compileToText(page, pages);
      await page.evaluate(() => {
        for (const canvas of document.querySelectorAll<HTMLElement>("#pdf-body canvas")) canvas.dataset.old = "";
      });
      await page.locator("#build").click();
      await expect(page.locator("#pdf-body canvas[data-old]")).toHaveCount(0);
    };
    // The space between the change mark and each side of the pane, in px.
    const gaps = async () => {
      await expect(page.locator("#pdf-body .pdf-change")).toHaveCount(1);
      return body.evaluate((element) => {
        const mark = (element.querySelector(".pdf-change") as HTMLElement).getBoundingClientRect();
        const left = mark.left - element.getBoundingClientRect().left - element.clientLeft;
        return { left, right: element.clientWidth - left - mark.width };
      });
    };
    await compileToText(page, words("one", "one"));
    await enterWorkspace(page, { wait: false });
    await expect(page.locator("#status-text")).toHaveText(/^Built 1 page/);
    for (let i = 0; i < 3; i += 1) await page.locator("#pdf-zoom-in").click();
    await expect(page.locator("#pdf-zoom-level")).toHaveText("200%");
    await expect.poll(() => body.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(200);
    await body.evaluate((element) => element.scrollTo(0, 0));

    // The right column changes: just far enough to show it, with a small margin.
    await rebuild(words("one", "two"));
    let gap = await gaps();
    expect(gap.right).toBeGreaterThan(4);
    expect(gap.right).toBeLessThan(40);
    expect(await body.evaluate((element) => element.scrollTop)).toBe(0);

    // A change in view sideways moves nothing. "tow" is as wide as "two".
    const there = await scrollLeft();
    await rebuild(words("one", "tow"));
    await gaps();
    expect(await scrollLeft()).toBe(there);

    // And back to the left column.
    await body.evaluate((element) => element.scrollTo(element.scrollWidth, 0));
    await rebuild(words("two", "tow"));
    gap = await gaps();
    expect(gap.left).toBeGreaterThan(4);
    expect(gap.left).toBeLessThan(40);

    // A mark wider than the pane shows its start.
    await body.evaluate((element) => element.scrollTo(element.scrollWidth, 0));
    await rebuild(words("W".repeat(24), "tow"));
    gap = await gaps();
    expect(gap.right).toBeLessThan(0);
    expect(gap.left).toBeGreaterThan(4);
    expect(gap.left).toBeLessThan(40);
    expect(errors).toEqual([]);
  });
});

test("a rebuild briefly marks on the pages where the changed words landed", async ({ app }) => {
  const { page, errors } = app;
  const rounds = (count: string): Word[][] => [
    [{ str: "Scenario", x: 40, y: 60 }],
    [{ str: `Played over ${count} Rounds`, x: 40, y: 102 }],
  ];
  const marks = page.locator("#pdf-body .pdf-change");

  // The first build, the one opening starts, has nothing to compare against.
  await compileToText(page, rounds("13"));
  await enterWorkspace(page, { wait: false });
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  await expect(PAGES(page)).toHaveCount(2);
  await expect(marks).toHaveCount(0);

  await compileToText(page, rounds("14"));
  // With the changed line in view there is nothing to scroll to, so at the
  // first frame that shows the new pages, the marks are there too.
  await page.locator("#pdf-body").evaluate((pane) => {
    pane.scrollTop = pane.querySelectorAll<HTMLElement>("canvas.pdf-page")[1].offsetTop;
  });
  await page.evaluate(() => {
    const old = document.querySelector("#pdf-body canvas.pdf-page");
    const look = () => {
      const now = document.querySelector("#pdf-body canvas.pdf-page");
      if (!now || now === old) return void requestAnimationFrame(look);
      document.body.dataset.marksAtFirstFrame = String(document.querySelectorAll("#pdf-body .pdf-change").length);
    };
    requestAnimationFrame(look);
  });
  await page.locator("#build").click();
  await expect(page.locator("body")).toHaveAttribute("data-marks-at-first-frame", "1");
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  await expect(marks).toHaveCount(1);

  // On page 2, on the line of the changed word.
  const placed = await page.evaluate(() => {
    const canvas = document.querySelectorAll("#pdf-body canvas.pdf-page")[1].getBoundingClientRect();
    const mark = (document.querySelector("#pdf-body .pdf-change") as HTMLElement).getBoundingClientRect();
    const ratio = canvas.width / 297;
    return { left: (mark.left - canvas.left) / ratio, bottom: (mark.bottom - canvas.top) / ratio };
  });
  expect(placed.left).toBeGreaterThan(40);
  expect(placed.left).toBeLessThan(150);
  expect(Math.abs(placed.bottom - 102)).toBeLessThan(8);

  // One shape: opaque marks, their rim in the same colour, in one layer that alone is see-through,
  // so where marks overlap the shade stays the same.
  const look = await page.evaluate(() => {
    const mark = document.querySelector("#pdf-body .pdf-change") as HTMLElement;
    const layer = mark.parentElement as HTMLElement;
    const style = getComputedStyle(mark);
    return {
      background: style.backgroundColor,
      shadow: style.boxShadow,
      border: style.borderTopWidth,
      opacity: style.opacity,
      layer: layer.className,
      layerOpacity: Number(getComputedStyle(layer).opacity),
    };
  });
  const yellow = "rgb(240, 176, 0)";
  expect(look).toMatchObject({ background: yellow, shadow: `${yellow} 0px 0px 0px 2px`, border: "0px", opacity: "1" });
  expect(look.layer).toBe("pdf-changes");
  expect(look.layerOpacity).toBeGreaterThan(0);
  expect(look.layerOpacity).toBeLessThan(1);

  // The mark fades and goes.
  await expect(marks).toHaveCount(0);

  expect(errors, "the page reported errors around the rebuild").toEqual([]);
});

/**
 * Double-clicks a spot on a drawn page, given in PDF points from its top-left.
 *
 * @param page
 * @param index 0-based page
 * @param point in points; the stub's pages are STUB_PAGE_WIDTH_PT wide
 */
async function doubleClickPdf(page: Page, index: number, point: { x: number; y: number }): Promise<void> {
  const canvas = PAGES(page).nth(index);
  const box = await canvas.boundingBox();
  if (box === null) throw new Error(`page ${index + 1} is not drawn`);
  const ratio = box.width / STUB_PAGE_WIDTH_PT;
  await canvas.dblclick({ position: { x: point.x * ratio, y: point.y * ratio } });
}

/** A scenario source and a page 2 that prints its third line. */
const JUMP_SOURCE = "== Heading\n\nMarmalade dragons guard the orchard.\n";
const JUMP_PAGES: Word[][] = [[], [{ str: "Marmalade dragons guard the orchard.", x: 40, y: 108 }]];
/** On the first word of page 2. */
const JUMP_POINT = { x: 55, y: 105 };

/**
 * Builds JUMP_SOURCE into JUMP_PAGES.
 *
 * @param page
 */
async function buildJumpPdf(page: Page): Promise<void> {
  await setEditorText(page, JUMP_SOURCE);
  await compileToText(page, JUMP_PAGES);
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  await expect(PAGES(page)).toHaveCount(2);
}

test("a double-click on a PDF page moves the editor to its source line, through edits since the build", async ({
  app,
}) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await buildJumpPdf(page);

  await doubleClickPdf(page, 1, JUMP_POINT);
  await expect.poll(() => editorCursor(page)).toMatchObject({ line: 2 });
  await expect.poll(() => flashedLines(page)).toEqual([3]);
  // The flash goes away on its own, and the cursor stays.
  await expect.poll(() => flashedLines(page)).toEqual([]);
  expect(await editorCursor(page)).toMatchObject({ line: 2 });

  // A line inserted above, with no rebuild: the same spot is line 4 now.
  await setEditorSelection(page, { line: 0, ch: 0 });
  await insertInEditor(page, 0, "// inserted\n");
  await doubleClickPdf(page, 1, JUMP_POINT);
  await expect.poll(() => editorCursor(page)).toMatchObject({ line: 3 });
  await expect.poll(() => flashedLines(page)).toEqual([4]);

  expect(errors, "the page reported errors around the double-clicks").toEqual([]);
});

test("at a stacked width a double-click on a PDF page brings the editor into view", async ({ app }) => {
  const { page, errors } = app;
  // Narrow from the start: the pane fits its pages to the width it had when they were drawn.
  await page.setViewportSize({ width: 600, height: 800 });
  await enterWorkspace(page);
  await buildJumpPdf(page);

  await page.locator("#pdf-pane").scrollIntoViewIfNeeded();
  await expect(page.locator("#editor-pane")).not.toBeInViewport({ ratio: 1 });
  await doubleClickPdf(page, 1, JUMP_POINT);
  await expect.poll(() => editorCursor(page)).toMatchObject({ line: 2 });
  await expect(page.locator("#editor-pane")).toBeInViewport({ ratio: 1 });

  expect(errors, "the page reported errors around the double-click").toEqual([]);
});

test("a failed build keeps the last good PDF above the error, with no jump outside the scenario", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  await failCompiles(page, { line: 3, inside: "macros" });
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText("Build failed.");
  await expect(page.locator("#error-panel")).toBeVisible();
  await expect(PAGES(page)).toHaveCount(3);
  await expect(PAGES(page).first()).toBeVisible();
  await expect(page.locator("#download-pdf")).toBeEnabled();
  await expect(page.locator("#download-png")).toBeEnabled();
  await expect(page.locator("#first-error")).toHaveText("lib/book.typ:3: unknown variable: foo");
  await expect(page.locator("#first-error button")).toHaveCount(0);
  expect(await markedLines(page)).toEqual([]);

  expect(errors, "the page reported errors around the failed build").toEqual([]);
});

test("Download saves the PDF's own bytes, and as PNG a zip of the three pages", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  // The PDF download names the zip's stem the same way: capture it from there.
  await page.locator("#download").click();
  const [pdfDownload] = await Promise.all([page.waitForEvent("download"), page.locator("#download-pdf").click()]);
  expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/);
  const pdfChunks: Buffer[] = [];
  for await (const chunk of await pdfDownload.createReadStream()) pdfChunks.push(chunk);
  expect([...Buffer.concat(pdfChunks)]).toEqual(await page.evaluate(() => globalThis.__stubPdfBytes));
  const stem = pdfDownload.suggestedFilename().replace(/\.pdf$/, "");

  await page.locator("#download").click();
  const [pngDownload] = await Promise.all([page.waitForEvent("download"), page.locator("#download-png").click()]);
  expect(pngDownload.suggestedFilename()).toBe(`${stem}.zip`);

  const stream = await pngDownload.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  const entries = readZipEntries(Buffer.concat(chunks));

  expect(entries.map((entry) => entry.name)).toEqual([`${stem}_1.png`, `${stem}_2.png`, `${stem}_3.png`]);
  assertValidCrc32(entries);
  const expectedWidth = Math.floor((STUB_PAGE_WIDTH_PT * PNG_DPI) / 72);
  const expectedHeight = Math.floor((STUB_PAGE_HEIGHT_PT * PNG_DPI) / 72);
  entries.forEach((entry, index) => {
    const bytes = Buffer.from(entry.data);
    expect([...bytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(bytes.readUInt32BE(16)).toBe(expectedWidth);
    expect(bytes.readUInt32BE(20)).toBe(expectedHeight);
    // Each stub page fills its middle with its own red, so a page saved under
    // another page's name shows here.
    const [red] = pngPixel(entry.data, Math.floor(expectedWidth / 2), Math.floor(expectedHeight / 2));
    expect(Math.abs(red - stubPageRed(index)), `${entry.name} is not page ${index + 1}`).toBeLessThanOrEqual(2);
  });

  expect(errors, "the page reported errors around the PNG export").toEqual([]);
});

/**
 * The editor's cursor line, 1-based, and every line carrying the build-error
 * mark.
 *
 * @param page
 */
async function editorState(
  page: Page,
): Promise<{ cursor: number; focused: boolean; lineCount: number; marked: number[] }> {
  return {
    cursor: (await editorCursor(page)).line + 1,
    focused: await editorHasFocus(page),
    lineCount: await editorLineCount(page),
    marked: await markedLines(page),
  };
}

test("a build error in the scenario jumps the editor to its line", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  // The last line: far enough down that the jump has to scroll.
  const { lineCount } = await editorState(page);
  expect(lineCount, "the picked scenario is too short to test a jump").toBeGreaterThan(5);
  await failCompiles(page, { line: lineCount, inside: "scenario" });

  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText("Build failed.");
  const jump = page.locator("#first-error button.error-jump");
  await expect(jump).toContainText(`Line ${lineCount}`);
  await expect(jump).toContainText(`:${lineCount}: unknown variable: foo`);
  expect((await editorState(page)).marked).toEqual([lineCount]);

  await jump.click();
  const after = await editorState(page);
  expect(after.cursor).toBe(lineCount);
  expect(after.focused).toBe(true);
  // The editor renders only the lines in view, so the mark showing means it scrolled there.
  await expect(page.locator(".build-error-line")).toBeInViewport();

  // The next build clears the mark.
  await page.evaluate(() => {
    delete globalThis.__stubCompileResult;
  });
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  expect((await editorState(page)).marked).toEqual([]);

  expect(errors, "the page reported errors around the failed build").toEqual([]);
});

test("a Polish scenario builds with lang pl from the translated path, and an error there marks its line", async ({
  app,
}) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await setEditorText(page, '#import "/lib/book.typ": *\n\n#set text(lang: "pl")\n\n#foo\n');
  await page.evaluate(() => {
    globalThis.__stubCompileResult = (options) => {
      const { path } = options.files[options.files.length - 1];
      const diagnostic = { path: `/${path}`, range: "4:0-4:4", severity: "error", message: "unknown variable: foo" };
      return { pdf: null, diagnostics: [diagnostic] };
    };
  });

  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText("Build failed.");

  const compiles = await callsTo(page, "Worker.compile");
  const request = compiles[compiles.length - 1].args[0] as StubCompileOptions & { source: string };
  const { scenario, lang } = request.inputs;
  const source = scenario.replace(/[^/]+$/, "translated/pl/$&.typ");
  expect(lang).toBe("pl");
  expect(request.source).toBe(source);
  expect(request.files.map((file) => file.path)).toContain(source);
  expect(request.files.map((file) => file.path)).not.toContain(`${scenario}.typ`);
  // The error is shown as one of the open scenario.
  await expect(page.locator("#first-error button.error-jump")).toContainText(`${scenario}.typ:5: unknown variable`);
  expect((await editorState(page)).marked).toEqual([5]);

  expect(errors, "the page reported errors around the Polish build").toEqual([]);
});

test("a build error shows as a diagnostic: hover message, F8, cleared by the next build", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  // The error marks the "#foo" put at the end of line 3.
  await appendToEditorLine(page, 2, " #foo");
  await failCompiles(page, { line: 3, inside: "scenario" });

  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText("Build failed.");
  await expect(page.locator(".cm-lintRange-error")).toHaveText("#foo");

  await page.locator(".cm-lint-marker-error").hover();
  await expect(page.locator(".cm-tooltip-lint")).toContainText("unknown variable: foo");

  await setEditorSelection(page, { line: 0, ch: 0 });
  await focusEditor(page);
  await page.keyboard.press("F8");
  expect((await editorState(page)).cursor).toBe(3);

  // The next build clears the diagnostic.
  await page.evaluate(() => {
    delete globalThis.__stubCompileResult;
  });
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
  await expect(page.locator(".cm-lintRange-error")).toHaveCount(0);
  await expect(page.locator(".cm-lint-marker-error")).toHaveCount(0);

  expect(errors, "the page reported errors around the failed build").toEqual([]);
});

/**
 * Repository paths the uploads dialog has staged for the build, read from the
 * app's __state hook: the dialog no longer prints them.
 *
 * @param page
 */
async function stagedPaths(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const state = globalThis.__state as NonNullable<typeof globalThis.__state>;
    return [...state.uploadedFiles.keys()].sort();
  });
}

/**
 * A staged file's contents as text, read from the app's __state hook.
 *
 * @param page
 * @param path
 */
async function stagedText(page: Page, path: string): Promise<string | null> {
  return page.evaluate((path: string) => {
    const state = globalThis.__state as NonNullable<typeof globalThis.__state>;
    const bytes = state.uploadedFiles.get(path);
    return bytes ? new TextDecoder().decode(bytes) : null;
  }, path);
}

// A map editor save string, in the shape of the files in assets/map-files/.
const MAP_CODE = "eJy10z1LhDEMAOD/0vkNpGmbNrc1bQMuLo7i4MeBB+IL54mD+N89pcMhjnd0CAkZHpL09tPt1w==";

/**
 * An in-memory file: nothing is added to the repository, and the bytes never
 * leave the browser — uploads.ts stages them in the virtual filesystem the
 * build compiles from.
 *
 * @param name
 * @param mimeType
 */
function fakeFile(name: string, mimeType = "image/png"): { name: string; mimeType: string; buffer: Buffer } {
  return { name, mimeType, buffer: Buffer.from("not really an image, and never decoded") };
}

// SCENARIO_NAME's file-safe form, which the dialog names uploads after.
const SLUG = "tier_two_probe";

test("the uploads dialog opens from the header, closes, and names the header after the scenario", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  const dialog = page.locator("#upload-dialog");
  const open = page.locator("#upload-open");
  await expect(dialog).toBeHidden();

  await open.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await open.click();
  await expect(dialog).toBeVisible();
  await page.locator("#upload-panel-tab-header").click();

  // The status never shows where in the repository a file goes.
  await expect(page.locator("#upload-header-status")).not.toContainText("assets/");
  await expect(page.locator("#upload-maps-status")).not.toContainText("assets/");

  // The header card appears carrying the scenario's name and the file's own
  // extension, whatever the file was called, with a thumbnail of the image
  // and a toast confirming the upload.
  const headerCard = page.locator("#upload-header-card");
  const headerRename = page.locator("#upload-header-name");
  await expect(headerCard).toBeHidden();
  await expect(page.locator("#upload-header-add")).toHaveText("Upload an image");
  await page.locator("#upload-header").setInputFiles(fakeFile("probe-header.png"));
  await expect(headerCard).toBeVisible();
  await expect(headerCard).toContainText("probe-header.png");
  await expect(headerRename).toHaveValue(`${SLUG}.png`);
  await expect(page.locator("#upload-header-preview")).toHaveAttribute("src", /^blob:/);
  await expect(page.locator("#toast")).toBeVisible();
  await expect(page.locator("#toast")).toHaveText(`Header image uploaded as ${SLUG}.png.`);
  await expect(page.locator("#upload-header-add")).toHaveText("Upload an image");
  expect(await stagedPaths(page)).toEqual([`assets/images/${SLUG}.png`]);

  // Retyping the target name re-stages it; a name with spaces or TeX-hostile
  // characters is normalized, and the box shows the result once left.
  await headerRename.fill("my cover (1) pic");
  await headerRename.blur();
  await expect(headerRename).toHaveValue("my_cover_1_pic.png");
  expect(await stagedPaths(page)).toEqual(["assets/images/my_cover_1_pic.png"]);

  // A JPG keeps its extension; anything LaTeX cannot include is refused and
  // the staged header stays.
  await page.locator("#upload-header").setInputFiles(fakeFile("Photo.JPG", "image/jpeg"));
  await expect(headerRename).toHaveValue(`${SLUG}.jpg`);
  expect(await stagedPaths(page)).toEqual([`assets/images/${SLUG}.jpg`]);
  await page.locator("#upload-header").setInputFiles(fakeFile("art.webp", "image/webp"));
  await expect(page.locator("#upload-header-status")).toHaveClass(/bad/);
  expect(await stagedPaths(page)).toEqual([`assets/images/${SLUG}.jpg`]);

  // Done closes it and hands focus back to the button that opened it; the
  // staged files survive that.
  await page.locator("#upload-done").click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await expect(headerRename).toHaveValue(`${SLUG}.jpg`);
  expect(await stagedPaths(page)).toEqual([`assets/images/${SLUG}.jpg`]);

  // The card's remove button unstages the header and puts the add button back.
  await page.getByRole("button", { name: "Remove header image" }).click();
  await expect(headerCard).toBeHidden();
  await expect(page.locator("#upload-header-add")).toHaveText("Upload an image");
  expect(await stagedPaths(page)).toEqual([]);

  expect(errors, "the page reported errors while uploading").toEqual([]);
});

test("map layouts are named after the scenario and the player counts ticked for each", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await page.locator("#upload-open").click();

  const status = page.locator("#upload-maps-status");
  const maps = page.locator("#upload-maps");

  // Only PNG is accepted; one bad file stages none of the selection.
  await maps.setInputFiles([fakeFile("a.png"), fakeFile("b.jpg", "image/jpeg")]);
  await expect(status).toHaveClass(/bad/);
  expect(await stagedPaths(page)).toEqual([]);

  // One layout: the scenario's plain name.
  await maps.setInputFiles([fakeFile("export.png")]);
  const rows = page.locator("#upload-maps-names .upload-map");
  await expect(rows).toHaveCount(1);
  await expect(rows.first().locator(".upload-rename")).toHaveValue(`${SLUG}.png`);
  await expect(rows.first().locator(".upload-preview")).toHaveAttribute("src", /^blob:/);
  await expect(page.locator("#toast")).toHaveText("Map image export.png uploaded.");
  expect(await stagedPaths(page)).toEqual([`assets/maps/${SLUG}.png`]);

  // Two layouts share a name until their player counts are ticked.
  await rows
    .first()
    .getByRole("button", { name: /remove/i })
    .click();
  await expect(rows).toHaveCount(0);
  await maps.setInputFiles([fakeFile("small.png"), fakeFile("big.png")]);
  await expect(rows).toHaveCount(2);
  await expect(page.locator("#toast")).toHaveText("2 map images uploaded.");
  await expect(status).toHaveClass(/bad/);
  const small = rows.nth(0);
  const big = rows.nth(1);
  await small.getByRole("checkbox", { name: "2", exact: true }).check();
  await small.getByRole("checkbox", { name: "3", exact: true }).check();
  await big.getByRole("checkbox", { name: "4", exact: true }).check();
  await expect(small.locator(".upload-rename")).toHaveValue(`${SLUG}_2-3p.png`);
  await expect(big.locator(".upload-rename")).toHaveValue(`${SLUG}_4p.png`);
  await expect(status).not.toHaveClass(/bad/);
  expect(await stagedPaths(page)).toEqual([`assets/maps/${SLUG}_2-3p.png`, `assets/maps/${SLUG}_4p.png`]);

  // The map editor's save string is optional, and travels as a one-line
  // .map file under its layout's name.
  await big.locator(".upload-mapfile-input").fill(MAP_CODE);
  expect(await stagedPaths(page)).toEqual([
    `assets/map-files/${SLUG}_4p.map`,
    `assets/maps/${SLUG}_2-3p.png`,
    `assets/maps/${SLUG}_4p.png`,
  ]);
  expect(await stagedText(page, `assets/map-files/${SLUG}_4p.map`)).toBe(`${MAP_CODE}\n`);

  // A typed name sticks, even when the counts change afterwards, and the
  // map-editor file follows it.
  await big.locator(".upload-rename").fill(`${SLUG}_short`);
  await big.getByRole("checkbox", { name: "5", exact: true }).check();
  await expect(big.locator(".upload-rename")).toHaveValue(`${SLUG}_short.png`);
  expect(await stagedPaths(page)).toEqual([
    `assets/map-files/${SLUG}_short.map`,
    `assets/maps/${SLUG}_2-3p.png`,
    `assets/maps/${SLUG}_short.png`,
  ]);

  expect(errors, "the page reported errors while uploading").toEqual([]);
});

test("map images add up across picks, skip the map-editor file, and can be removed", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await page.locator("#upload-open").click();

  const maps = page.locator("#upload-maps");
  const rows = page.locator("#upload-maps-names .upload-map");

  // A second pick adds to the first, with no map-editor file on either.
  await maps.setInputFiles([fakeFile("two.png")]);
  await expect(rows).toHaveCount(1);
  await rows.first().getByRole("checkbox", { name: "2", exact: true }).check();
  await maps.setInputFiles([fakeFile("three.png")]);
  await expect(rows).toHaveCount(2);
  await rows.nth(1).getByRole("checkbox", { name: "3", exact: true }).check();
  expect(await stagedPaths(page)).toEqual([`assets/maps/${SLUG}_2p.png`, `assets/maps/${SLUG}_3p.png`]);

  // The save string is pasted into a text box, joined back into one line,
  // and unstaged by emptying the box. Anything that is not base64 is flagged
  // and staged as no map file at all.
  const second = rows.nth(1);
  const mapCode = second.getByRole("textbox", { name: "Map editor string for layout 2" });
  await mapCode.fill(`  ${MAP_CODE.slice(0, 20)}\n${MAP_CODE.slice(20)}  `);
  await mapCode.blur();
  await expect(mapCode).toHaveValue(MAP_CODE);
  expect(await stagedText(page, `assets/map-files/${SLUG}_3p.map`)).toBe(`${MAP_CODE}\n`);
  await mapCode.fill("<not a save string>");
  await expect(mapCode).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#upload-maps-status")).toHaveClass(/bad/);
  expect(await stagedPaths(page)).toEqual([`assets/maps/${SLUG}_2p.png`, `assets/maps/${SLUG}_3p.png`]);
  await mapCode.fill("");
  await expect(mapCode).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#upload-maps-status")).not.toHaveClass(/bad/);
  expect(await stagedPaths(page)).toEqual([`assets/maps/${SLUG}_2p.png`, `assets/maps/${SLUG}_3p.png`]);

  // The add button says there is already a layout.
  await expect(page.locator("#upload-maps-add")).toHaveText("Upload another PNG");

  // Removing a layout unstages it and keeps the other as it was.
  await rows
    .first()
    .getByRole("button", { name: /remove/i })
    .click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first().locator(".upload-rename")).toHaveValue(`${SLUG}_3p.png`);
  expect(await stagedPaths(page)).toEqual([`assets/maps/${SLUG}_3p.png`]);

  expect(errors, "the page reported errors while uploading").toEqual([]);
});

/**
 * Puts text in the editor and the cursor after the first "|" in it.
 *
 * @param page
 * @param marked
 */
async function setEditor(page: Page, marked: string): Promise<void> {
  const at = marked.indexOf("|");
  await setEditorText(page, marked.replace("|", ""));
  await focusEditor(page);
  // The text up to the marker, to find its line and column.
  const before = marked.slice(0, at).split("\n");
  await setEditorSelection(page, { line: before.length - 1, ch: before[before.length - 1].length });
}

test("the editor suggests uploaded image paths, by keyboard and by mouse", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);
  await page.locator("#upload-open").click();
  await page.locator("#upload-header").setInputFiles(fakeFile("cover.png"));
  await page.locator("#upload-maps").setInputFiles([fakeFile("small.png"), fakeFile("big.png")]);
  const rows = page.locator("#upload-maps-names .upload-map");
  await rows.nth(0).getByRole("checkbox", { name: "2", exact: true }).check();
  await rows.nth(1).getByRole("checkbox", { name: "4", exact: true }).check();
  await page.locator("#upload-done").click();

  const list = completionList(page);
  const options = list.getByRole("option");
  const header = "#scenario(image: ";
  const map = "#map(";

  // Ctrl-Space in the header's image argument offers the header image only;
  // Enter writes it in.
  await setEditor(page, `${header}"|")\n${map}"")\n`);
  await expect(list).toBeHidden();
  await page.keyboard.press("Control+Space");
  await expect(options).toHaveText([`images/${SLUG}.png`]);
  await page.keyboard.press("Enter");
  await expect(list).toBeHidden();
  expect(await editorLine(page, 0)).toBe(`${header}"images/${SLUG}.png")`);

  // Typing inside #map opens the list by itself, narrowed to what
  // was typed. Arrows move the highlight and wrap; Escape closes it.
  await setEditor(page, `${map}"|")`);
  await page.keyboard.type("tier");
  await expect(options).toHaveText([`${SLUG}_2p.png`, `${SLUG}_4p.png`]);
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  expect(await editorLine(page, 0)).toBe(`${map}"tier")`);

  // Typing on narrows the list; the Tab key picks as Enter does.
  await page.keyboard.type("_two_probe_4");
  await expect(options).toHaveText([`${SLUG}_4p.png`]);
  await page.keyboard.press("Tab");
  expect(await editorLine(page, 0)).toBe(`${map}"${SLUG}_4p.png")`);

  // A click picks too, replacing the whole path the cursor was in, and
  // leaves the editor focused.
  await setEditor(page, `${map}"|old.png")`);
  await page.keyboard.press("Control+Space");
  await expect(options).toHaveCount(2);
  await options.nth(0).hover();
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  await options.nth(1).click();
  await expect(list).toBeHidden();
  expect(await editorLine(page, 0)).toBe(`${map}"${SLUG}_4p.png")`);
  await expect.poll(() => editorHasFocus(page)).toBe(true);

  // Deleting inside an argument opens the list too, after a short pause,
  // with no character typed: the path left over is what it narrows by.
  await setEditor(page, `${header}"images/old|.png")`);
  for (let i = 0; i < 3; i++) await page.keyboard.press("Backspace");
  await expect(options).toHaveText([`images/${SLUG}.png`]);
  await page.keyboard.press("Enter");
  expect(await editorLine(page, 0)).toBe(`${header}"images/${SLUG}.png")`);

  // Outside an image argument, Ctrl-Space offers nothing.
  await setEditor(page, "Plain text|");
  await page.keyboard.press("Control+Space");
  await expect(list).toBeHidden();

  expect(errors, "the page reported errors while completing").toEqual([]);
});

test("the editor suggests glyph names with their pictures after a colon", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  const list = completionList(page);
  const options = list.getByRole("option");

  // Typing :go opens the list, and every row shows the glyph's picture.
  await setEditor(page, "Gain |");
  await page.keyboard.type(":go");
  await expect(options.first()).toHaveText("gold");
  await expect(options.first().locator("img")).toHaveAttribute("src", "../repo/assets/glyphs/gold.svg");
  // Enter writes the name and closes it.
  await page.keyboard.press("Enter");
  await expect(list).toBeHidden();
  expect(await editorLine(page, 0)).toBe("Gain :gold:");

  // -mono and colored variants are never offered.
  await setEditor(page, "Gain |");
  await page.keyboard.type(":");
  await expect(options.first()).toBeVisible();
  const offered = await options.allTextContents();
  expect(offered.filter((name) => /(-mono|-yellow|-red)$/.test(name) || name === "arrow_right_gray")).toEqual([]);

  // Letters in order narrow it too, and a click picks.
  await page.keyboard.press("Escape");
  await setEditor(page, "Gain |");
  await page.keyboard.type(":mrlp");
  await expect(options).toHaveText(["morale_positive"]);
  await options.first().click();
  expect(await editorLine(page, 0)).toBe("Gain :morale_positive:");
  await expect.poll(() => editorHasFocus(page)).toBe(true);

  // A colon that ends a word offers nothing.
  await setEditor(page, "Count:|");
  await page.keyboard.press("Control+Space");
  await expect(list).toBeHidden();

  // The dark theme draws a glyph's yellow variant, where it has one.
  await setEditor(page, "Gain |");
  await page.keyboard.type(":attack");
  const attack = options.filter({ hasText: /^attack$/ });
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await expect(attack.locator("img:visible")).toHaveAttribute("src", "../repo/assets/glyphs/attack.svg");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await expect(attack.locator("img:visible")).toHaveAttribute("src", "../repo/assets/glyphs/attack-yellow.svg");

  expect(errors, "the page reported errors while completing glyphs").toEqual([]);
});
