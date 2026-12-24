// Tier 2. The visual gate for the workspace: each state, in both themes, at a
// desktop and a phone width. The assertions are about layout and tokens, not
// pixel baselines. With CAPTURE_WORKSPACE set, each cell also writes a PNG for a
// human to review: CAPTURE_WORKSPACE=<dir> writes to that directory (relative to
// the working directory), CAPTURE_WORKSPACE=1 to web/test-results/workspace-states/,
// which Playwright empties at the start of the next run. Without it the spec
// writes nothing.
//
// The hover cell is not captured: a hover is not a stable screenshot.

import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { appendToEditorLine, editorBox, focusEditor, markedLines } from "../helpers/editor.ts";
import { chooseFromMenu, EMPTY_PDF_TEXT, expect, test } from "./fixtures.ts";
import { enterWorkspace, failCompiles, holdCompiles, stopOpeningBuild } from "./workspace.ts";

const THEME_KEY = "wasm-scenario-builder:theme";
const CAPTURE = process.env.CAPTURE_WORKSPACE;
const SCREENS =
  CAPTURE === "1" ? resolve(import.meta.dirname, "../../test-results/workspace-states") : resolve(CAPTURE ?? ".");

const THEMES = ["light", "dark"] as const;
const WIDTHS = [
  { width: 1280, height: 800 },
  { width: 412, height: 915 },
] as const;

// The @theme scale in styles/app.css, in px at a 16px root.
const SCALE_PX = {
  code: 12,
  editor: 13,
  small: 0.85 * 16,
  ui: 0.88 * 16,
  body: 0.95 * 16,
  heading: 1.1 * 16,
  title: 1.3 * 16,
  icon: 16,
};

interface State {
  /** Gets the open workspace into the state. */
  reach: (page: Page) => Promise<void>;
  /** What the state shows, in every theme and at every width. */
  check?: (page: Page) => Promise<void>;
}

/** Presses Build against a failing engine and waits for the error. */
async function buildFailing(page: Page, inside: "scenario" | "macros"): Promise<void> {
  await failCompiles(page, { line: 3, inside });
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText("Build failed.");
  await expect(page.locator("#first-error")).toBeVisible();
}

const STATES: Record<string, State> = {
  empty: {
    reach: async (page) => {
      await expect(page.locator("#pdf-empty")).toHaveText(EMPTY_PDF_TEXT);
    },
  },
  loading: {
    reach: async (page) => {
      // The opening build is held, which keeps the pane on its loading state.
      await expect(page.locator(".empty-pdf.loading")).toBeVisible();
    },
  },
  // Opening builds the scenario, so there is nothing left to do.
  default: { reach: async () => {} },
  "error-line": {
    reach: async (page) => {
      // The stub log's context is `l.3 \foo`: put that token at the end of line 3.
      await appendToEditorLine(page, 2, " #foo");
      await buildFailing(page, "scenario");
      await expect(page.locator("#first-error button.error-jump")).toContainText("unknown variable: foo");
      expect(await markedLines(page)).toEqual([3]);
    },
    check: async (page) => {
      // The cue is not the colour alone: a squiggle under the token and a marker in the lint gutter.
      await expect(page.locator(".cm-lintRange-error")).toHaveText("#foo");
      const marker = page.locator(".cm-lint-marker-error");
      await expect(marker).toHaveCount(1);
      const number = page.locator(".cm-lineNumbers .cm-gutterElement", { hasText: /^3$/ });
      await expect(async () => {
        const [markerBox, numberBox] = await Promise.all([marker.boundingBox(), number.boundingBox()]);
        if (!markerBox || !numberBox) throw new Error("the lint marker or line 3's number is not drawn");
        const middle = markerBox.y + markerBox.height / 2;
        expect(middle, "the lint marker is not on line 3's row").toBeGreaterThan(numberBox.y);
        expect(middle, "the lint marker is not on line 3's row").toBeLessThan(numberBox.y + numberBox.height);
      }).toPass({ timeout: 5000 });
    },
  },
  "error-no-line": {
    reach: async (page) => {
      await buildFailing(page, "macros");
      await expect(page.locator("#first-error button")).toHaveCount(0);
    },
  },
  "editor-focused": {
    reach: async () => {},
    check: async (page) => {
      const editor = page.locator(".cm-editor");
      // The ring is an overlay above the gutter, not an outline, which the gutter would cover.
      const outline = () => editor.evaluate((node) => getComputedStyle(node, "::after").borderLeftStyle);
      // The workspace opens with the editor focused; start from a blur.
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      // CodeMirror toggles cm-focused 10 ms after the focus event, so poll.
      await expect.poll(outline, "the editor keeps its ring after blur").toBe("none");
      await focusEditor(page);
      await expect(editorBox(page)).toBeFocused();
      await expect.poll(outline, "the focused editor shows no ring").toBe("solid");
    },
  },
  disabled: {
    reach: async (page) => {
      const zoomOut = page.locator("#pdf-zoom-out");
      for (let i = 0; i < 3; i += 1) await zoomOut.click();
    },
    check: async (page) => {
      await expect(page.locator("#pdf-zoom-level")).toHaveText("50%");
      await expect(page.locator("#pdf-zoom-out")).toBeDisabled();
    },
  },
};

/**
 * The facts every cell holds.
 *
 * @param page
 * @param width the viewport width in px
 */
async function assertContract(page: Page, width: number): Promise<void> {
  if (width <= 412) {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "the page scrolls sideways").toBeLessThanOrEqual(0);
  }

  const sizes = await page.evaluate(() => {
    const seen: { where: string; size: number }[] = [];
    for (const node of document.querySelectorAll("#workspace, #workspace *")) {
      // A container's size is only inherited by what it holds (the body's 15px base is no step on
      // the scale), so the check reads the elements that draw text themselves.
      const draws = [...node.childNodes].some(
        (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim(),
      );
      if (!draws) continue;
      const size = Number.parseFloat(getComputedStyle(node).fontSize);
      const id = node.id ? `#${node.id}` : "";
      const classes = typeof node.className === "string" && node.className ? `.${node.className.split(" ")[0]}` : "";
      seen.push({ where: `${node.tagName.toLowerCase()}${id}${classes}`, size });
    }
    return seen;
  });
  const steps = Object.values(SCALE_PX);
  const strays = sizes.filter(({ size }) => !steps.some((step) => Math.abs(step - size) < 0.01));
  expect(strays, "font sizes off the type scale").toEqual([]);

  const { editorBackground, paneBackground, content, ink } = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--ink)";
    document.body.append(probe);
    const ink = getComputedStyle(probe).color;
    probe.remove();
    return {
      editorBackground: getComputedStyle(document.querySelector(".cm-editor") as Element).backgroundColor,
      paneBackground: getComputedStyle(document.querySelector("#editor-pane") as Element).backgroundColor,
      content: getComputedStyle(document.querySelector(".cm-content") as Element).color,
      ink,
    };
  });
  expect(editorBackground, "the editor background differs from its pane").toBe(paneBackground);
  expect(content, "the editor text is not --ink").toBe(ink);
}

for (const [name, { reach, check }] of Object.entries(STATES)) {
  test(`workspace ${name}, in both themes, at both widths`, async ({ app }) => {
    const { page, errors } = app;
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [THEME_KEY, THEMES[0]]);
    await page.reload();

    // Two states have no PDF yet, so the opening build must not finish.
    const release = name === "empty" || name === "loading" ? await holdCompiles(page) : null;
    await enterWorkspace(page, { wait: release === null });
    if (release && name === "empty") await stopOpeningBuild(page, release);
    await reach(page);

    for (const theme of THEMES) {
      if (theme !== THEMES[0]) await chooseFromMenu(page, "theme-toggle");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      for (const size of WIDTHS) {
        await test.step(`${theme}, ${size.width}px`, async () => {
          await page.setViewportSize(size);
          await check?.(page);
          await assertContract(page, size.width);
          if (CAPTURE) {
            mkdirSync(SCREENS, { recursive: true });
            await page.screenshot({ path: resolve(SCREENS, `${name}-${theme}-${size.width}.png`) });
          }
        });
      }
    }
    // A held compile ends with the page.
    expect(errors, "the page reported errors").toEqual([]);
  });
}
