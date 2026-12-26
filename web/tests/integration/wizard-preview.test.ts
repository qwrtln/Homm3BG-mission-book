// Tier 2. The start wizard's PDF preview: the pane beside the wizard while it is
// open, the builds its answers start, and the hand-over of the pane to the
// scenario that is created or returned to. What a build's text holds for each
// answer is tier 1's business.

import type { Page } from "@playwright/test";

import { withScenarioLanguage } from "../../shared/languages.ts";
import { phraseRuns } from "../../shared/phrasebook.ts";
import { SCENARIO_TEXT, templatePath } from "../../shared/scenario-text/index.ts";
import { editorText, setEditorText } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, OPEN_ROW, openCreate, test } from "./fixtures.ts";
import { enterWorkspace, failCompiles, forgetEngineCalls, holdCompiles, SCENARIO_NAME } from "./workspace.ts";

/** A chip's text on screen, where a glyph is a picture. */
const drawn = (chip: string): string =>
  phraseRuns(chip)
    .map((run) => ("text" in run ? run.text : ""))
    .join("");

const PREVIEW = "draft-scenarios/clash/wizard_preview";
const UP_TO_DATE = "Preview up to date.";
const PAGES = "#pdf-body canvas.pdf-page";

/** What one compile was asked to build. */
interface Compile {
  scenario: string;
  text: string;
}

/** Every compile the stub engine was asked for, in order. */
async function compiles(page: Page): Promise<Compile[]> {
  return page.evaluate(() =>
    (globalThis.__stubEngineCalls ?? [])
      .filter((call) => call.method === "Worker.compile")
      .map((call) => {
        const request = call.args[0] as {
          inputs: { scenario: string };
          files: { path: string; content: unknown }[];
        };
        const { scenario } = request.inputs;
        return { scenario, text: String(request.files.find((file) => file.path === `${scenario}.typ`)?.content) };
      }),
  );
}

async function lastCompile(page: Page): Promise<Compile | undefined> {
  return (await compiles(page)).at(-1);
}

/** Waits for the preview to hold pages built from the latest answers. */
async function previewBuilt(page: Page): Promise<void> {
  await expect(page.locator("#status-text")).toHaveText(UP_TO_DATE);
  await expect(page.locator(PAGES)).toHaveCount(3);
}

/** Opens the wizard and waits for its first preview. */
async function openPreview(page: Page): Promise<void> {
  await openCreate(page);
  await page.locator("#start-wizard").click();
  await expect(page.locator("#wizard")).toBeVisible();
  await previewBuilt(page);
}

/**
 * Watches the PDF pane in every frame from now on: the fewest pages it showed,
 * and every left edge and width it had.
 *
 * @returns reads what was seen, and stops watching
 */
async function watchPane(page: Page): Promise<() => Promise<{ fewestPages: number; places: string[] }>> {
  await page.evaluate(() => {
    const seen = { fewestPages: Number.POSITIVE_INFINITY, places: new Set<string>(), frame: 0 };
    const look = () => {
      const pane = document.querySelector("#pdf-pane") as HTMLElement;
      const { left, width } = pane.getBoundingClientRect();
      // A pane off screen shows no pages.
      const pages = width > 0 ? pane.querySelectorAll("canvas.pdf-page").length : 0;
      seen.fewestPages = Math.min(seen.fewestPages, pages);
      seen.places.add(`${Math.round(left)} ${Math.round(width)}`);
      seen.frame = requestAnimationFrame(look);
    };
    look();
    (globalThis as unknown as { __pane: typeof seen }).__pane = seen;
  });
  return () =>
    page.evaluate(() => {
      const seen = (globalThis as unknown as { __pane: { fewestPages: number; places: Set<string>; frame: number } })
        .__pane;
      cancelAnimationFrame(seen.frame);
      return { fewestPages: seen.fewestPages, places: [...seen.places] };
    });
}

/** Leaves the editor for the welcome screen, past the unsaved-work question. */
async function backToWelcome(page: Page): Promise<void> {
  await page.locator("#back-to-welcome").click();
  await page.locator("#confirm-ok").click();
  await expect(page.locator(OPEN_ROW)).toBeVisible();
}

test("the preview follows the wizard: builds, failures, closing and opening again", async ({ app }) => {
  const { page, errors } = app;
  const status = page.locator("#status-text");
  const category = page.locator("#wizard-category");
  const waits = /^The preview waits: .*unknown variable: foo$/;
  const fix = () =>
    page.evaluate(() => {
      globalThis.__stubCompileResult = undefined;
    });

  await test.step("a first build that fails says so, with no pages to keep", async () => {
    await failCompiles(page, { line: 1, inside: "scenario" });
    await page.locator("#start-wizard").click();
    await expect(status).toHaveText(waits);
    await expect(page.locator("#pdf-empty")).toHaveText("The preview appears once your answers build.");
    await expect(page.locator("#error-panel")).toBeHidden();
    expect((await compiles(page)).map((c) => c.scenario)).toEqual([PREVIEW]);
    await fix();
    await category.getByLabel("Coop").check();
    await previewBuilt(page);
  });

  await test.step("the wizard and the PDF stand side by side, with no editor", async () => {
    await expect(page.locator("#welcome")).toBeVisible();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#workspace")).toHaveClass(/\bpreviewing\b/);
    await expect(page.locator("#pdf-pane")).toBeVisible();
    await expect(page.locator("#status-bar")).toBeVisible();
    await expect(page.locator("#editor-pane")).toBeHidden();
    await expect(page.locator("#pane-divider")).toBeHidden();
    await expect(page.locator("#start-wizard")).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => window.__state?.workspaceShown)).toBe(false);
  });

  await test.step("a pick rebuilds, and the old pages stay meanwhile", async () => {
    // The fixture turns "Build as you type" off: the preview builds all the same.
    expect(await page.evaluate(() => window.__state?.autoBuild)).toBe(false);
    await forgetEngineCalls(page);
    const release = await holdCompiles(page);
    const seen = await watchPane(page);
    await category.getByLabel("Clash").check();
    await expect.poll(async () => (await lastCompile(page))?.text).toContain("type: [Clash Scenario]");
    // Past QUIET_MS the build shows its progress: the pages are still under it.
    await expect(page.locator("#build-progress")).toBeVisible();
    await expect(page.locator(PAGES)).toHaveCount(3);
    await release();
    await previewBuilt(page);
    expect((await seen()).fewestPages, "the pane went blank during the rebuild").toBe(3);
    expect(await compiles(page)).toHaveLength(1);
  });

  await test.step("typing rebuilds once, not once for each character", async () => {
    await forgetEngineCalls(page);
    await page.locator("#wizard-name").pressSequentially("Slow Probe");
    await expect.poll(async () => (await lastCompile(page))?.text).toContain("title: [Slow Probe]");
    await previewBuilt(page);
    expect(await compiles(page), "typing built more than once").toHaveLength(1);
  });

  await test.step("a failed build keeps the pages and reports in the status bar only", async () => {
    await failCompiles(page, { line: 1, inside: "scenario" });
    await category.getByLabel("Alliance").check();
    await expect(status).toHaveText(waits);
    await expect(page.locator(PAGES)).toHaveCount(3);
    await expect(page.locator("#error-panel")).toBeHidden();
    await fix();
    await category.getByLabel("Coop").check();
    await previewBuilt(page);
    await expect(page.locator("#error-panel")).toBeHidden();
  });

  await test.step("the copy picker hides the preview, and the wizard brings it back with the answers", async () => {
    await forgetEngineCalls(page);
    // Left inside the typing pause: the build that was waiting must not run.
    await page.locator("#wizard-name").fill("Kept name");
    await page.locator("#start-copy").click();
    await expect(page.locator("#workspace")).toBeHidden();
    await expect(page.locator("#wizard")).toBeHidden();
    await expect(page.locator("#search")).toBeVisible();
    await expect(page.locator(PAGES), "closing emptied the pane").toHaveCount(3);

    await page.locator("#start-wizard").click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#wizard-name")).toHaveValue("Kept name");
    await expect.poll(async () => (await lastCompile(page))?.text).toContain("title: [Kept name]");
    await previewBuilt(page);
    expect(await compiles(page), "a build ran while the preview was closed").toHaveLength(1);
  });

  expect(errors, "the page reported errors while the preview followed the wizard").toEqual([]);
});

test.describe("with motion", () => {
  // The PDF must not slide or blink on the way into the editor: only motion can show that.
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("Create scenario opens the editor and the PDF stays where it is", async ({ app }) => {
    const { page, errors } = app;
    await openPreview(page);
    await page.locator("#wizard-name").fill("Preview Probe");
    await page.locator("#wizard-category").getByLabel("Clash").check();
    await page.locator("#wizard-next").click();
    await page.locator("#wizard-lore").fill("Kept lore.");
    await page.locator("#wizard-next").click();
    await page.locator("#wizard-rounds button[data-value='12']").click();
    // Every later pane keeps what it was prefilled with.
    const step = page.locator("#wizard-step");
    for (let next = 4; next <= 12; next++) {
      await page.locator("#wizard-next").click();
      await expect(step).toHaveText(`Step ${next} of 12`);
    }
    await expect.poll(async () => (await lastCompile(page))?.text).toContain("_Kept lore._");
    await previewBuilt(page);

    const seen = await watchPane(page);
    await page.locator("#wizard-next").click();
    await expect(page.locator("#workspace")).not.toHaveClass(/\bpreviewing\b/);
    await expect(page.locator("#editor-pane")).toBeVisible();
    await expect(page.locator("#welcome")).toBeHidden();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    await expect(page.locator(PAGES)).toHaveCount(3);
    const { fewestPages, places } = await seen();
    expect(fewestPages, "the pages left the pane on the way into the editor").toBe(3);
    expect(places, "the PDF pane moved").toHaveLength(1);
    await expect(page.locator("#workspace")).not.toHaveClass(/\bentering\b/);

    const built = await compiles(page);
    const preview = built.filter((c) => c.scenario === PREVIEW).at(-1);
    expect(built.at(-1)?.scenario).toBe("draft-scenarios/clash/preview_probe");
    expect(built.at(-1)?.text).toBe(preview?.text);
    expect(await editorText(page)).toBe(preview?.text);

    expect(errors, "the page reported errors while creating from the preview").toEqual([]);
  });

  for (const { layout, viewport, axis } of [
    { layout: "side by side", viewport: { width: 1280, height: 720 }, axis: "left" },
    { layout: "stacked", viewport: { width: 390, height: 844 }, axis: "top" },
  ] as const) {
    test(`the preview eases out ${layout}, with its pages, and can be called back`, async ({ app }) => {
      const { page, errors } = app;
      await page.setViewportSize(viewport);
      await openPreview(page);
      // Chromium can hold `display: none` back until a transition ends, Firefox
      // cannot: the exit must not rest on that. Slowed down, so that a loaded
      // machine still draws frames on the way.
      await page.addStyleTag({
        content: "#workspace { transition-behavior: normal !important; transition-duration: 1s !important; }",
      });
      // Where the pane stands once the entrance is over.
      await page.waitForFunction(() => document.querySelector("#workspace")?.getAnimations().length === 0);

      // Clicks away, and reads the pane in every frame until it is out of sight.
      const frames = await page.evaluate(
        (side) =>
          new Promise<{ at: number; pages: number }[]>((resolve) => {
            const workspace = document.querySelector("#workspace") as HTMLElement;
            const pane = document.querySelector("#pdf-pane") as HTMLElement;
            const seen: { at: number; pages: number }[] = [];
            const look = () => {
              const box = pane.getBoundingClientRect();
              const shown = box.width > 0 && getComputedStyle(workspace).visibility === "visible";
              if (!shown) return resolve(seen);
              seen.push({ at: box[side], pages: pane.querySelectorAll("canvas.pdf-page").length });
              requestAnimationFrame(look);
            };
            look();
            document.querySelector<HTMLElement>("#start-copy")?.click();
          }),
        axis,
      );
      const places = frames.map((frame) => frame.at);
      const between = new Set(places.filter((at) => at > places[0] + 1));
      expect(between.size, `the pane vanished instead of leaving: ${places.join(" ")}`).toBeGreaterThan(5);
      expect(places, "the pane turned back").toEqual([...places].sort((a, b) => a - b));
      expect(Math.min(...frames.map((frame) => frame.pages)), "the pages left before the pane").toBe(3);

      // Gone, it takes no room and no clicks.
      await expect(page.locator("#workspace")).toBeHidden();
      const room = await page.evaluate(() => {
        const welcome = document.querySelector("#welcome") as HTMLElement;
        const content = welcome.parentElement as HTMLElement;
        return [content.clientWidth - welcome.offsetWidth, content.clientHeight - welcome.offsetHeight];
      });
      expect(room, "the closed preview still takes room").toEqual([0, 0]);

      // Called back halfway out, it returns and stays.
      await page.locator("#start-wizard").click();
      await previewBuilt(page);
      await page.evaluate(() => document.querySelector<HTMLElement>("#start-copy")?.click());
      await expect(page.locator("#workspace")).toHaveClass("preview-out");
      await page.evaluate(() => document.querySelector<HTMLElement>("#start-wizard")?.click());
      await expect(page.locator("#workspace")).toHaveClass("previewing");
      await page.waitForFunction(() => document.querySelector("#workspace")?.getAnimations().length === 0);
      await expect(page.locator("#pdf-pane")).toBeInViewport({ ratio: 0.99 });
      await expect(page.locator(PAGES)).toHaveCount(3);

      expect(errors, "the page reported errors while the preview left").toEqual([]);
    });
  }
});

test("a scenario left open behind the welcome screen survives the preview, and deleting it leaves the preview working", async ({
  app,
}) => {
  const { page, errors } = app;
  await test.step("the preview borrows the pane, and returning gives the scenario its own PDF", async () => {
    await enterWorkspace(page);
    const own = `${await editorText(page)}\n// ${SCENARIO_NAME}, edited\n`;
    await setEditorText(page, own);
    await backToWelcome(page);

    await openPreview(page);
    await expect(page.locator("#editor-pane")).toBeHidden();
    expect((await lastCompile(page))?.scenario).toBe(PREVIEW);
    await forgetEngineCalls(page);

    // The preview's pages must not show beside the editor, not even for a frame.
    await page.evaluate((selector) => {
      for (const canvas of document.querySelectorAll<HTMLElement>(selector)) canvas.dataset.preview = "";
      const state = globalThis as unknown as { __flashed: boolean };
      state.__flashed = false;
      const look = () => {
        const editor = document.querySelector<HTMLElement>("#editor-pane");
        if (editor?.getBoundingClientRect().width && document.querySelector("canvas[data-preview]")) {
          state.__flashed = true;
        }
        requestAnimationFrame(look);
      };
      look();
    }, PAGES);
    await page.locator(OPEN_ROW).click();
    await expect(page.locator("#editor-pane")).toBeVisible();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    await expect(page.locator(PAGES)).toHaveCount(3);
    expect(await page.evaluate(() => (globalThis as unknown as { __flashed: boolean }).__flashed)).toBe(false);
    expect(await editorText(page)).toBe(own);
    const returned = await lastCompile(page);
    expect(returned?.scenario).not.toBe(PREVIEW);
    expect(returned?.text).toBe(own);
  });

  await test.step("deleting the parked scenario leaves the preview working", async () => {
    // Deleted while the preview's own build runs: that build must still arrive.
    await backToWelcome(page);
    await openPreview(page);
    await forgetEngineCalls(page);
    const release = await holdCompiles(page);
    await page.locator("#wizard-category").getByLabel("Coop").check();
    await expect.poll(async () => (await compiles(page)).length).toBe(1);
    await page.locator("#resume-list .resume-delete").click();
    await page.locator("#confirm-ok").click();
    await expect(page.locator(OPEN_ROW)).toHaveCount(0);
    await release();
    await previewBuilt(page);
    await page.locator("#wizard-category").getByLabel("Alliance").check();
    await expect.poll(async () => (await lastCompile(page))?.text).toContain("type: [Alliance Scenario]");
    await previewBuilt(page);
  });

  expect(errors, "the page reported errors around the parked scenario").toEqual([]);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the PDF stands under the wizard, which shows its head and first field", async ({ app }) => {
    const { page, errors } = app;
    await openPreview(page);

    // Polled: the panes are still moving when the first pages arrive.
    await expect(async () => {
      const box = async (selector: string) => {
        const found = await page.locator(selector).boundingBox();
        if (!found) throw new Error(`${selector} is not on screen`);
        return found;
      };
      const welcome = await box("#welcome");
      const workspace = await box("#workspace");
      expect(workspace.y, "the PDF is not below the wizard").toBeGreaterThanOrEqual(welcome.y + welcome.height - 1);
      for (const selector of ["#wizard .wizard-head", "#wizard-category"]) {
        const part = await box(selector);
        expect(part.y, `${selector} is above the visible part`).toBeGreaterThanOrEqual(welcome.y - 1);
        expect(part.y + part.height, `${selector} is behind the PDF`).toBeLessThanOrEqual(
          welcome.y + welcome.height + 1,
        );
      }
    }).toPass({ timeout: 10000 });
    await expect(page.locator("#wizard-category input").first()).toBeFocused();

    const overflow = await page.evaluate(() =>
      [document.documentElement, document.querySelector("#welcome") as HTMLElement].map(
        (element) => element.scrollWidth - element.clientWidth,
      ),
    );
    expect(overflow, "something scrolls sideways").toEqual([0, 0]);

    expect(errors, "the page reported errors on a phone").toEqual([]);
  });
});

/** The language the last compile was asked for, and the source it read. */
async function lastLanguageCompile(page: Page): Promise<{ lang: string; text: string } | undefined> {
  return page.evaluate(() => {
    const call = (globalThis.__stubEngineCalls ?? []).filter((c) => c.method === "Worker.compile").at(-1);
    if (!call) return undefined;
    const { inputs, source, files } = call.args[0] as {
      inputs: { lang: string };
      source: string;
      files: { path: string; content: unknown }[];
    };
    return { lang: inputs.lang, text: String(files.find((file) => file.path === source)?.content) };
  });
}

test("the wizard writes in the scenario language, and follows a change of it", async ({ app }) => {
  const { page, errors } = app;
  const polish = SCENARIO_TEXT.pl;
  // A checkout without the Polish template gets the English one under the Polish marker.
  await page.route("**/repo/templates/pl/wizard.typ", async (route) => {
    const response = await route.fetch();
    if (response.ok()) return route.fulfill({ response });
    const english = await page.request.get(`/web/repo/${templatePath("wizard", "en")}`);
    return route.fulfill({ body: withScenarioLanguage(await english.text(), "pl") });
  });
  // The language change loads the list of translated copies, which a fresh checkout lacks.
  await page.route("**/repo/**/translated/pl/**", (route) =>
    route.fulfill({ contentType: "text/plain; charset=utf-8", body: "#scenario(\n  title: [PL],\n)\n" }),
  );
  const units = page.locator("#wizard-units");
  const choose = (language: string) => page.locator(`#language-choice input[value='${language}']`).check();

  await openPreview(page);
  await expect(units).toHaveValue(SCENARIO_TEXT.en.defaultUnits);

  await test.step("Polish rebuilds the preview, with Polish units and chips", async () => {
    await forgetEngineCalls(page);
    await choose("pl");
    await expect.poll(async () => (await lastLanguageCompile(page))?.lang).toBe("pl");
    expect((await lastLanguageCompile(page))?.text).toContain('#set text(lang: "pl")');
    expect((await lastLanguageCompile(page))?.text).toContain(polish.untitled);
    await previewBuilt(page);
    await expect(units).toHaveValue(polish.defaultUnits);
    await expect(page.locator("#wizard-chips .wizard-chip")).toHaveText(polish.eventChips.map(drawn));
    await expect(page.locator("#wizard-rule-chips .wizard-chip")).toHaveText(polish.ruleChips.map(drawn));
  });

  await test.step("typed units survive a change of language", async () => {
    await page.locator("#wizard-name").fill("Language Probe");
    await page.locator("#wizard-category").getByLabel("Clash").check();
    await page.locator("#wizard-next").click();
    await page.locator("#wizard-next").click();
    await page.locator("#wizard-rounds button[data-value='12']").click();
    await page.locator("#wizard-next").click();
    await page.locator("#wizard-next").click();
    await units.fill("My own Unit");
    // The language stands beside the start cards, a step out of the wizard.
    for (const language of ["en", "pl"]) {
      await page.locator("#wizard-leave").click();
      await choose(language);
      await page.locator("#start-wizard").click();
      await expect(units).toHaveValue("My own Unit");
    }
  });

  await test.step("the created scenario names Polish", async () => {
    const step = page.locator("#wizard-step");
    for (let next = 5; next <= 12; next++) {
      await expect(step).toHaveText(`Step ${next} of 12`);
      await page.locator("#wizard-next").click();
    }
    await expect.poll(() => editorText(page)).toContain('#set text(lang: "pl")');
    expect(await editorText(page)).toContain(polish.kinds.clash);
    expect(await editorText(page)).toContain("My own Unit");
  });

  expect(errors, "the page reported errors while the language changed").toEqual([]);
});
