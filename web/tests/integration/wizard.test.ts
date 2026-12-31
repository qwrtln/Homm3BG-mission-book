// Tier 2. The start wizard on the welcome screen: entering and leaving it,
// the gates on its required panes, the Next / Skip button, and the hand-off
// that opens the generated scenario in the editor with its header image
// staged. What the generator writes for each answer is tier 1's business
// (scenario-wizard.test.ts); here the text is only checked to have arrived.

import type { Page } from "@playwright/test";

import { MAP_EDITOR_URL } from "../../app/modules/config.ts";
import { templatePath } from "../../shared/scenario-text/index.ts";
import { fillScenarioTemplate } from "../../shared/scenario-wizard.ts";
import { editorText, setEditorText } from "../helpers/editor.ts";
import { expect, test } from "./fixtures.ts";

const NAME = "Wizard Probe";
const SLUG = "wizard_probe";
/** The answers of the panes whose part goes when they are skipped. */
const SKIPPED = { tilePool: null, defeat: null, timedEvents: null, rules: null };

/**
 * One repository file, through the static server's /web/repo/ alias.
 *
 * @param page
 * @param path
 */
async function repoFile(page: Page, path: string): Promise<string> {
  const response = await page.request.get(`/web/repo/${path}`);
  expect(response.ok(), `the static server would not serve ${path}`).toBe(true);
  return response.text();
}

interface FakeFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

/**
 * @param name
 * @param mimeType
 */
function fakeFile(name: string, mimeType = "image/png"): FakeFile {
  return { name, mimeType, buffer: Buffer.from("not really an image, and never decoded") };
}

/**
 * @param page
 */
async function openWizard(page: Page): Promise<void> {
  await page.locator("#start-wizard").click();
  await expect(page.locator("#wizard")).toBeVisible();
}

/**
 * Fills pane 1 with a valid name and a game mode, and moves on.
 *
 * @param page
 * @param options
 */
async function answerBasics(
  page: Page,
  {
    name = NAME,
    mode = "Clash",
    author,
    header,
  }: { name?: string; mode?: string; author?: string; header?: FakeFile } = {},
): Promise<void> {
  await page.locator("#wizard-name").fill(name);
  await page.locator("#wizard-category").getByLabel(mode).check();
  if (author) await page.locator("#wizard-author").fill(author);
  if (header) {
    await page.locator("#wizard-header").setInputFiles(header);
    await expect(page.locator("#wizard-header-preview")).toHaveAttribute("src", /^blob:/);
  }
  await page.locator("#wizard-next").click();
  await expect(page.locator("#wizard-pane-lore")).toBeVisible();
}

type LaterPane = "resources" | "units" | "buildings" | "pool" | "map" | "conditions" | "events" | "rules" | "maps";

/** Panes 4-12, in order. The last one creates the scenario. */
const LATER_PANES: LaterPane[] = [
  "resources",
  "units",
  "buildings",
  "pool",
  "map",
  "conditions",
  "events",
  "rules",
  "maps",
];

/**
 * From pane 1 to pane 4: a valid name and game mode, no lore, 12 Rounds.
 *
 * @param page
 * @param options
 */
async function reachSetup(page: Page, options: { name?: string; mode?: string } = {}): Promise<void> {
  await openWizard(page);
  await answerBasics(page, options);
  await page.locator("#wizard-next").click(); // Skip the lore
  await page.locator("#wizard-rounds button[data-value='12']").click();
  await page.locator("#wizard-next").click();
  await expect(page.locator("#wizard-pane-resources")).toBeVisible();
}

/**
 * Goes through panes 4-12 and creates the scenario. A pane without an answer
 * callback is skipped: the prefilled Starting Units are cleared first, and
 * pane 6 goes on with nothing ticked. Pane 4's income and resources fields
 * are prefilled with actual values, so it is always answered and left as it
 * is unless the caller's callback changes it.
 *
 * @param page
 * @param answer
 */
async function runSetup(page: Page, answer: Partial<Record<LaterPane, () => Promise<void>>> = {}): Promise<void> {
  for (const pane of LATER_PANES) {
    await expect(page.locator(`#wizard-pane-${pane}`)).toBeVisible();
    const fill = answer[pane];
    if (fill) await fill();
    else if (pane === "units") await page.locator("#wizard-units").fill("");
    await page.locator("#wizard-next").click();
  }
  await expect(page.locator("#editor-pane")).toBeVisible();
}

/**
 * Presses Next, or Back, until the pane shows.
 *
 * @param page
 * @param pane the pane id after "wizard-pane-"
 * @param button
 */
async function moveTo(page: Page, pane: string, button: "next" | "back" = "next"): Promise<void> {
  const target = page.locator(`#wizard-pane-${pane}`);
  for (let i = 0; i < 12 && !(await target.isVisible()); i++) await page.locator(`#wizard-${button}`).click();
  await expect(target).toBeVisible();
}

test("the start choice switches between copy or blank and the wizard", async ({ app }) => {
  const { page, errors } = app;

  await expect(page.locator("#wizard")).toBeHidden();
  await expect(page.locator("#start-copy")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#start-wizard")).toHaveAttribute("aria-pressed", "false");
  await openWizard(page);
  await expect(page.locator("#start-wizard")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#start-copy")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#search")).toBeHidden();
  await expect(page.locator("#go")).toBeHidden();
  await expect(page.locator("#wizard-pane-basics")).toBeVisible();
  await expect(page.locator("#wizard-pane-lore")).toBeHidden();
  await expect(page.locator("#wizard-step")).toHaveText(/^Step 1 of \d+$/);
  // Game mode comes first, then the name, the author and the header image,
  // each under its own heading, and none of them marked "(optional)".
  await expect(page.locator("#wizard-category input").first()).toBeFocused();
  await expect(page.locator("#wizard-pane-basics :is(h3, legend)")).toHaveText([
    "Game mode",
    "Scenario name",
    "Author",
    "Header image",
  ]);
  await expect(page.locator("#wizard-pane-basics")).not.toContainText("optional");
  // The browser's own file picker never shows; the Add button stands in for it.
  await expect(page.locator("#wizard-header")).toBeHidden();
  await expect(page.locator("#wizard-header-add")).toBeVisible();
  await expect(page.locator("#wizard-back")).toBeDisabled();
  // Clash is preselected.
  await expect(page.locator("#wizard-category input:checked")).toHaveValue("clash");
  await expect(page.locator("#wizard-category legend")).toHaveText("Game mode");
  // Campaign is not in the wizard.
  await expect(page.locator("#wizard-category input")).toHaveCount(3);

  await page.locator("#start-copy").click();
  await expect(page.locator("#wizard")).toBeHidden();
  await expect(page.locator("#search")).toBeVisible();
  await expect(page.locator("#go")).toBeVisible();

  expect(errors, "the page reported errors while switching the start choice").toEqual([]);
});

test("pane 1 needs a valid name, and refuses a name with a local draft", async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(
    (path) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, "% an earlier draft\n"),
    `draft-scenarios/coops/${SLUG}.typ`,
  );
  await openWizard(page);
  const next = page.locator("#wizard-next");
  const error = page.locator("#wizard-name-error");

  await expect(next).toBeDisabled();
  await expect(page.locator("#wizard-hint")).toHaveText("Name your scenario to continue.");

  await page.locator("#wizard-name").fill("ab");
  await expect(error).toHaveText("Use at least 3 characters.");
  await expect(next).toBeDisabled();

  await page.locator("#wizard-name").fill(NAME);
  await expect(error).toBeHidden();
  await expect(next, "a name was not enough with the preselected game mode").toBeEnabled();

  // The same name already has a draft under Coop.
  await page.locator("#wizard-category").getByLabel("Coop").check();
  await expect(error).toHaveText(
    "You already have a local draft with this name under Coop. Open it from the list, or pick another name.",
  );
  await expect(next).toBeDisabled();

  // Filed elsewhere, it collides with nothing.
  await page.locator("#wizard-category").getByLabel("Clash").check();
  await expect(error).toBeHidden();
  await expect(next).toBeEnabled();
  await expect(next).toHaveText("Next");

  // A bad header file is refused, and nothing is kept.
  await page.locator("#wizard-header").setInputFiles(fakeFile("art.webp", "image/webp"));
  await expect(page.locator("#wizard-header-status")).toHaveClass(/bad/);
  await expect(page.locator("#wizard-header-preview")).toBeHidden();

  await next.click();
  await expect(page.locator("#wizard-pane-lore")).toBeVisible();
  await expect(page.locator("#wizard-step")).toHaveText(/^Step 2 of \d+$/);

  expect(errors, "the page reported errors on pane 1").toEqual([]);
});

test("the lore pane can be skipped, the length pane cannot", async ({ app }) => {
  const { page, errors } = app;
  await openWizard(page);
  await answerBasics(page);
  await test.step("a skipped pane shows a grey Skip button, an answered one a green Next button", async () => {
    const next = page.locator("#wizard-next");

    await expect(page.locator("#wizard-lore")).toHaveAttribute("placeholder", /Power struggle at the border/);
    await expect(next).toHaveText("Skip");
    await expect(next).not.toHaveClass(/\bprimary\b/);
    await expect(next).toBeEnabled();

    await page.locator("#wizard-lore").fill("A dark tale.");
    await expect(next).toHaveText("Next");
    await expect(next).toHaveClass(/\bprimary\b/);

    await page.locator("#wizard-lore").fill("   ");
    await expect(next).toHaveText("Skip");

    // Back keeps the answers.
    await page.locator("#wizard-back").click();
    await expect(page.locator("#wizard-name")).toHaveValue(NAME);
    await expect(page.locator("#wizard-category input[value='clash']")).toBeChecked();
  });

  await test.step("the length pane cannot be skipped", async () => {
    await page.locator("#wizard-next").click(); // Back to the lore
    await page.locator("#wizard-next").click(); // Skip the lore
    await expect(page.locator("#wizard-pane-length")).toBeVisible();

    const next = page.locator("#wizard-next");
    await expect(page.locator("#wizard-rounds button")).toHaveCount(13);
    await expect(page.locator("#wizard-players button")).toHaveCount(8);
    await expect(next).toBeDisabled();
    await expect(next).toHaveText("Next");

    // Player counts alone are not a length.
    await page.locator("#wizard-players button[data-value='2']").click();
    await expect(next).toBeDisabled();

    // From the keyboard: the Round buttons take focus and Enter presses one.
    await page.locator("#wizard-rounds button[data-value='10']").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#wizard-rounds button[data-value='10']")).toHaveAttribute("aria-pressed", "true");
    await expect(next).toBeEnabled();

    // Single choice: another Round replaces it.
    await page.locator("#wizard-rounds button[data-value='12']").click();
    await expect(page.locator("#wizard-rounds [aria-pressed='true']")).toHaveCount(1);
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("creating after panes 1-3 opens the editor at #/drafts/<category>/<file> with the title, kind, author, lore, length and player count filled in", async ({
  app,
}) => {
  const { page, errors } = app;
  await openWizard(page);
  await answerBasics(page, { mode: "Alliance", author: "Tier Two" });
  await page.locator("#wizard-lore").fill('A "grim" tale.\n\nOf 50% luck & #1 heroes.');
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-rounds button[data-value='9']").click();
  for (const n of ["2", "3", "4", "6"]) await page.locator(`#wizard-players button[data-value='${n}']`).click();
  await page.locator("#wizard-next").click();
  await runSetup(page);

  await expect(page).toHaveURL(new RegExp(`#/drafts/alliances/${SLUG}$`));
  await expect(page.locator("#scenario-title")).toHaveText(NAME);
  await expect(page.locator("#scenario-category")).toHaveValue("alliances");

  const expected = fillScenarioTemplate(await repoFile(page, templatePath("wizard", "en")), {
    ...SKIPPED,
    name: NAME,
    category: "alliances",
    author: "Tier Two",
    lore: 'A "grim" tale.\n\nOf 50% luck & #1 heroes.',
    rounds: 9,
    playerCounts: [2, 3, 4, 6],
    buildings: [],
    // Pane 4 is prefilled with actual values, so it is answered by default.
    income: { gold: 10, building_materials: 0, valuables: 0 },
    resources: { gold: 10, building_materials: 0, valuables: 0 },
  });
  await expect.poll(() => editorText(page), { message: "the generated text never reached the editor" }).toBe(expected);
  const text = await editorText(page);
  expect(text).toContain("type: [Alliance Scenario],\n  title: [Wizard Probe]");
  expect(text).toContain(String.raw`*Author:* Tier Two`);
  expect(text).toContain('_A "grim" tale. Of 50% luck & \\#1 heroes._');
  expect(text).toContain("\n  9 Rounds\n");
  expect(text).toContain(String.raw`*Player Count:* 2--4 or 6`);

  // Saved to the local draft at once.
  const draft = await page.evaluate(
    (path) => localStorage.getItem(`wasm-scenario-builder:draft:${path}`),
    `draft-scenarios/alliances/${SLUG}.typ`,
  );
  expect(draft).toBe(expected);

  // Back on the welcome screen, the picker shows again, not the wizard.
  // The text exists nowhere but here, so leaving asks first.
  await page.locator("#back-to-welcome").click();
  await expect(page.locator("#confirm-title")).toHaveText("Leave with unsaved changes?");
  await page.locator("#confirm-ok").click();
  await expect(page.locator("#welcome-picker")).toBeVisible();
  await expect(page.locator("#wizard")).toBeHidden();

  expect(errors, "the page reported errors while creating a scenario").toEqual([]);
});

test("the header image appears in the upload popover and the generated title image path matches it", async ({
  app,
}) => {
  const { page, errors } = app;
  await openWizard(page);
  await answerBasics(page, { header: fakeFile("Cover Art.png") });
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-rounds button[data-value='12']").click();
  await page.locator("#wizard-next").click();
  await runSetup(page);

  await expect.poll(() => editorText(page)).toContain(String.raw`image: "images/${SLUG}.png"`);

  await page.locator("#upload-open").click();
  await expect(page.locator("#upload-dialog")).toBeVisible();
  await page.locator("#upload-panel-tab-header").click();
  await expect(page.locator("#upload-header-card")).toBeVisible();
  // The popover names the staged file by its target name: the one the heading references.
  await expect(page.locator("#upload-header-name")).toHaveValue(`${SLUG}.png`);
  await expect(page.locator("#upload-header-preview")).toHaveAttribute("src", /^blob:/);
  await expect(page.locator("#upload-header-add")).toHaveText("Upload an image");

  expect(errors, "the page reported errors while staging the header image").toEqual([]);
});

test("a reload after creating reopens the generated text from the local draft", async ({ app }) => {
  const { page, errors } = app;
  await openWizard(page);
  await answerBasics(page, { mode: "Coop" });
  await page.locator("#wizard-lore").fill("Reload probe.");
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-rounds button[data-value='8']").click();
  await page.locator("#wizard-next").click();
  await runSetup(page);

  await expect(page).toHaveURL(new RegExp(`#/drafts/coops/${SLUG}$`));
  await expect.poll(() => editorText(page)).toContain("_Reload probe._");
  const generated = await editorText(page);

  await page.reload();
  await expect(page.locator("#editor-pane")).toBeVisible();
  await expect.poll(() => editorText(page), { message: "the reload lost the generated text" }).toBe(generated);

  expect(errors, "the page reported errors while reopening the generated text").toEqual([]);
});

test("past its first step the wizard has the screen to itself, and one button leads back out", async ({ app }) => {
  const { page } = app;
  await openWizard(page);
  await expect(page.locator("#start-choice")).toBeVisible();
  await expect(page.locator("#wizard-leave")).toHaveCount(0);
  await answerBasics(page);
  for (const gone of [".welcome-intro", "#new-heading", "#start-choice", "#language-choice"]) {
    await expect(page.locator(gone)).toBeHidden();
  }
  await expect(page.locator(".wizard-head")).toBeInViewport();
  await expect(page.locator("#wizard-next")).toBeInViewport();

  await page.locator("#wizard-leave").click();
  await expect(page.locator("#wizard")).toBeHidden();
  await expect(page.locator("#start-choice")).toBeVisible();
  await expect(page.locator("#language-choice")).toBeVisible();

  // The wizard comes back where it was left.
  await page.locator("#start-wizard").click();
  await expect(page.locator("#wizard-step")).toHaveText("Step 2 of 12");
  await expect(page.locator(".wizard-head")).toBeInViewport();
});

test("switching back to copy or blank keeps the wizard's answers", async ({ app }) => {
  const { page, errors } = app;
  await openWizard(page);
  await answerBasics(page, { author: "Someone" });
  await page.locator("#wizard-lore").fill("Kept lore.");

  await page.locator("#wizard-leave").click();
  await expect(page.locator("#confirm-dialog")).toBeHidden();
  await expect(page.locator("#wizard")).toBeHidden();

  // Back in the wizard: same pane, same answers.
  await openWizard(page);
  await expect(page.locator("#wizard-pane-lore")).toBeVisible();
  await expect(page.locator("#wizard-lore")).toHaveValue("Kept lore.");
  await page.locator("#wizard-back").click();
  await expect(page.locator("#wizard-name")).toHaveValue(NAME);
  await expect(page.locator("#wizard-author")).toHaveValue("Someone");

  expect(errors, "the page reported errors while switching away and back").toEqual([]);
});

test("income and resources write both lines with glyphs, and income offers no empty value", async ({ app }) => {
  const { page, errors } = app;
  await reachSetup(page);
  const next = page.locator("#wizard-next");
  const income = page.locator("#wizard-income");

  // The selects hold the board's track and nothing else: income cannot be empty.
  const optionValues = (label: string) =>
    page.getByLabel(label).evaluate((select) => [...(select as HTMLSelectElement).options].map((o) => o.value));
  expect(await optionValues("Gold income")).toEqual(["10", "15", "20", "25", "30", "35", "40", "45"]);
  expect(await optionValues("Building Materials income")).toEqual(["0", "2", "4", "6", "8", "10", "12", "14"]);
  expect(await optionValues("Valuables income")).toEqual(["0", "1", "2", "3", "4", "5", "6", "7"]);
  await expect(income.locator("img.wizard-glyph")).toHaveCount(3);
  await expect(income.locator("img.wizard-glyph").first()).toHaveAttribute("src", /assets\/glyphs\/gold\.svg$/);
  await expect(page.locator("#wizard-resources img.wizard-glyph")).toHaveCount(3);
  // No light chip behind a glyph.
  expect(
    await income
      .locator("img.wizard-glyph")
      .first()
      .evaluate((img) => getComputedStyle(img).backgroundColor),
  ).toBe("rgba(0, 0, 0, 0)");

  // Income starts at the bottom of each track, so the pane is answered.
  await expect(page.getByLabel("Gold income")).toHaveValue("10");
  await expect(page.getByLabel("Building Materials income")).toHaveValue("0");
  await expect(page.getByLabel("Valuables income")).toHaveValue("0");
  await expect(page.getByLabel("Starting Gold", { exact: true })).toHaveValue("10");
  await expect(page.getByLabel("Starting Building Materials", { exact: true })).toHaveValue("0");
  await expect(page.getByLabel("Starting Valuables", { exact: true })).toHaveValue("0");
  await expect(next).toHaveText("Next");
  await expect(next).toHaveClass(/\bprimary\b/);

  await page.getByLabel("Building Materials income").selectOption("4");

  // The resource fields step with − and +, not the browser's spinner. Gold is
  // prefilled with 10; clear it first to check the − clamp at 0.
  const gold = page.getByLabel("Starting Gold", { exact: true });
  expect(await gold.evaluate((input) => getComputedStyle(input).appearance)).toBe("textfield");
  await gold.fill("");
  await page.getByRole("button", { name: "Decrease Starting Gold" }).click();
  await expect(gold, "− went below 0").toHaveValue("0");
  await page.getByRole("button", { name: "Increase Starting Gold" }).click();
  await expect(gold).toHaveValue("1");
  // From the keyboard.
  await page.getByRole("button", { name: "Increase Starting Gold" }).focus();
  await page.keyboard.press("Enter");
  await expect(gold).toHaveValue("2");

  // A value off the 0-99 range cannot go on; + brings it back into range.
  await gold.fill("150");
  await expect(next).toBeDisabled();
  await expect(page.locator("#wizard-hint")).toHaveText("Use a whole number from 0 to 99.");
  await page.getByRole("button", { name: "Increase Starting Gold" }).click();
  await expect(gold).toHaveValue("99");
  await expect(next).toBeEnabled();
  await gold.fill("20");
  await page.getByLabel("Starting Building Materials", { exact: true }).fill("6");
  await page.getByLabel("Starting Valuables", { exact: true }).fill("1");
  await expect(next).toBeEnabled();

  // Answered above, so runSetup leaves it as it is.
  await runSetup(page, { resources: async () => {} });
  const text = await editorText(page);
  expect(text).toContain(String.raw`*Starting Resources:* 20~:gold:, 6~:building_materials:, 1~:valuables:`);
  expect(text).toContain(String.raw`*Starting Income:* 10~:gold:, 4~:building_materials:, 0~:valuables:`);

  expect(errors, "the page reported errors on the resources pane").toEqual([]);
});

test("the starting units hint names the three Unit glyphs, and the prefilled text passes :bronze: through", async ({
  app,
}) => {
  const { page, errors } = app;
  await reachSetup(page);
  await runSetup(page, {
    // Left as prefilled, the pane is answered.
    units: async () => {
      const hint = page.locator("#wizard-pane-units .hint");
      await expect(hint).toContainText(":bronze:");
      await expect(hint).toContainText(":silver:");
      await expect(hint).toContainText(":golden:");
      await expect(hint.locator("img.wizard-glyph")).toHaveCount(3);
      await expect(hint.locator("img.wizard-glyph").last()).toHaveAttribute("src", /assets\/glyphs\/golden\.svg$/);
      await expect(page.locator("#wizard-units")).toHaveValue(
        [
          String.raw`A "Pack" of the cheapest :bronze: Units`,
          String.raw`A "Few" of the most expensive :bronze: Units`,
        ].join("\n"),
      );
      await expect(page.locator("#wizard-next")).toHaveText("Next");
    },
  });
  const text = await editorText(page);
  expect(text).toContain(
    [
      "*Starting Units:*",
      '  - A "Pack" of the cheapest :bronze: Units',
      '  - A "Few" of the most expensive :bronze: Units',
    ].join("\n"),
  );

  expect(errors, "the page reported errors on the starting units pane").toEqual([]);
});

test("the buildings pane needs no tick; ticked buildings follow the fixed order with Dwelling glyphs", async ({
  app,
}) => {
  const { page, errors } = app;
  await reachSetup(page);
  await runSetup(page, {
    buildings: async () => {
      await expect(page.locator("#wizard-buildings input[type='checkbox']")).toHaveCount(8);
      await expect(page.locator("#wizard-buildings img.wizard-glyph:not(.dark)")).toHaveCount(8);
      // Two columns: the Dwellings and the Citadel, then the rest.
      const columns = page.locator("#wizard-buildings .wizard-check-column");
      await expect(columns).toHaveCount(2);
      await expect(columns.nth(0).locator("input")).toHaveCount(4);
      expect(
        await columns
          .nth(0)
          .locator("input")
          .evaluateAll((boxes) => boxes.map((box) => (box as HTMLInputElement).value)),
      ).toEqual(["bronze", "silver", "golden", "citadel"]);
      const [first, second] = await Promise.all([columns.nth(0).boundingBox(), columns.nth(1).boundingBox()]);
      expect(second?.x, "the columns do not stand side by side").toBeGreaterThan(first?.x ?? 0);
      // The dark theme draws the yellow variant where there is one, and the Unit stars as they are.
      const citadel = page.locator("#wizard-buildings label").filter({ hasText: "Citadel" });
      const bronze = page.locator("#wizard-buildings label").filter({ hasText: "Bronze Dwelling" });
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
      await expect(citadel.locator("img:visible")).toHaveAttribute("src", /building_citadel\.svg$/);
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      await expect(citadel.locator("img:visible")).toHaveAttribute("src", /building_citadel-yellow\.svg$/);
      await expect(bronze.locator("img:visible")).toHaveAttribute("src", /bronze\.svg$/);
      expect(await bronze.locator("img").evaluate((img) => getComputedStyle(img).backgroundColor)).toBe(
        "rgba(0, 0, 0, 0)",
      );
      // Nothing ticked is an answer too: the button stays a green Next.
      await expect(page.locator("#wizard-next")).toHaveText("Next");
      await expect(page.locator("#wizard-next")).toHaveClass(/\bprimary\b/);
      await expect(page.locator("#wizard-next")).toBeEnabled();

      // Ticked out of order, from the keyboard for one of them.
      await page.getByLabel("Citadel").check();
      await page.getByLabel("Golden Dwelling").focus();
      await page.keyboard.press("Space");
      await page.getByLabel("Bronze Dwelling").check();
    },
  });
  expect(await editorText(page)).toContain(String.raw`*Town Buildings:* :bronze:~Dwelling, :golden:~Dwelling, Citadel`);

  expect(errors, "the page reported errors on the buildings pane").toEqual([]);
});

test("tile pool with 2 Far writes the random Far sentence", async ({ app }) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  await reachSetup(page);
  await runSetup(page, {
    pool: async () => {
      await expect(next).toHaveText("Skip");
      await expect(page.locator("#wizard-pool-counts")).toBeVisible();
      await page.locator("#wizard-pool-far").fill("7");
      await expect(next).toBeDisabled();
      await page.locator("#wizard-pool-far").fill("1");
      await page.getByRole("button", { name: "Increase Far (II–III) Map Tiles" }).click();
      await expect(page.locator("#wizard-pool-far")).toHaveValue("2");
      await expect(next).toBeEnabled();
      await expect(next).toHaveText("Next");
    },
  });
  expect(await editorText(page)).toContain("*Map Tile Pool:* Each player takes 2 random Far (II--III) Map Tiles\n");

  expect(errors, "the page reported errors on the tile pool pane").toEqual([]);
});

test("tile pool of zero is skipped and removes the line; map setup writes one item per non-zero tile type", async ({
  app,
}) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  await reachSetup(page);
  await runSetup(page, {
    pool: async () => {
      await page.locator("#wizard-pool-far").fill("1");
      await expect(next).toHaveText("Next");
      await page.locator("#wizard-pool-far").fill("0");
      await expect(next).toHaveText("Skip");
      await expect(next).toBeEnabled();
    },
    map: async () => {
      await expect(next).toHaveText("Skip");
      await page.getByLabel("Starting (I)", { exact: true }).fill("2");
      await expect(next).toHaveText("Next");
      await page.locator("#wizard-map-far").fill("4");
      await page.locator("#wizard-map-near").fill("0");
      await page.getByRole("button", { name: "Increase Center (VI–VII) Map Tiles" }).click();
      await expect(page.getByLabel("Center (VI–VII)", { exact: true })).toHaveValue("1");
    },
  });
  const text = await editorText(page);
  expect(text).not.toContain("Map Tile Pool");
  expect(text).not.toContain("Additional Bonus");
  expect(text).toContain("*Town Buildings:* None\n\n  == Map Setup");
  expect(text).toContain(
    [
      "Take the following Map Tiles and arrange them as shown in the Scenario map layout:",
      "  - 2 × Starting (I) Map Tiles",
      "  - 4 × Far (II--III) Map Tiles",
      "  - 1 × Center (VI--VII) Map Tile",
    ].join("\n"),
  );

  expect(errors, "the page reported errors on the map setup pane").toEqual([]);
});

test("map setup accepts a fixed count or a multiple of the players, and explains P", async ({ app }) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  const hint = page.locator("#wizard-hint");
  await reachSetup(page);
  await runSetup(page, {
    map: async () => {
      await expect(page.locator("#wizard-pane-map .hint")).toContainText(
        "a fixed number, or a multiple of the number of players",
      );
      const starting = page.locator("#wizard-map-starting");
      const startingMode = page.locator('.wizard-count[data-tile="starting"] .wizard-tile-mode');
      const startingFixed = startingMode.getByRole("button", { name: "Fixed" });
      const startingPerPlayer = startingMode.getByRole("button", { name: "× Players" });

      await expect(startingFixed).toHaveAttribute("aria-pressed", "true");
      await expect(startingPerPlayer).toHaveAttribute("aria-pressed", "false");

      // Fixed mode: past 20 cannot go on.
      await starting.fill("21");
      await expect(next).toBeDisabled();
      await expect(hint).toHaveText("Use a whole number from 0 to 20, or from 1 to 6 in × Players mode.");
      await expect(starting).toHaveAttribute("aria-invalid", "true");
      await starting.fill("2");
      await expect(next).toBeEnabled();

      // Switching to × Players keeps the value if it still fits, from the keyboard.
      await startingPerPlayer.focus();
      await page.keyboard.press("Enter");
      await expect(startingPerPlayer).toHaveAttribute("aria-pressed", "true");
      await expect(startingFixed).toHaveAttribute("aria-pressed", "false");
      await expect(starting, "× Players shows the multiple as 2P").toHaveValue("2P");
      await expect(next).toBeEnabled();
      await expect(next).toHaveText("Next");
      // The stepper counts in multiples too: P, 2P, 3P.
      const startingStepper = page.locator('.wizard-count[data-tile="starting"] .wizard-stepper');
      await startingStepper.getByRole("button", { name: /^Increase/ }).click();
      await expect(starting).toHaveValue("3P");
      await startingStepper.getByRole("button", { name: /^Decrease/ }).click();
      await startingStepper.getByRole("button", { name: /^Decrease/ }).click();
      await expect(starting).toHaveValue("P");
      await startingStepper.getByRole("button", { name: /^Decrease/ }).click();
      await expect(starting, "− went below P").toHaveValue("P");
      // Back to Fixed, the plain number returns.
      await startingFixed.click();
      await expect(starting).toHaveValue("1");
      await startingPerPlayer.click();
      await expect(hint).toHaveText("");

      // Past MAX_PER_PLAYER (6) in × Players mode cannot go on either.
      await starting.fill("7P");
      await expect(next).toBeDisabled();
      await starting.fill("P");

      const nearPerPlayer = page
        .locator('.wizard-count[data-tile="near"] .wizard-tile-mode')
        .getByRole("button", { name: "× Players" });
      await nearPerPlayer.click();
      await page.locator("#wizard-map-near").fill("2P");
      await page.locator("#wizard-map-center").fill("1");
    },
  });
  expect(await editorText(page)).toContain(
    [
      "Take the following Map Tiles and arrange them as shown in the Scenario map layout (P stands for the number of players):",
      "  - P × Starting (I) Map Tiles",
      "  - 2P × Near (IV--V) Map Tiles",
      "  - 1 × Center (VI--VII) Map Tile",
    ].join("\n"),
  );

  expect(errors, "the page reported errors on the map setup pane").toEqual([]);
});

test("Sea and Subterranean counts raise their count, follow it down, and are written", async ({ app }) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  await reachSetup(page);
  await runSetup(page, {
    pool: async () => {
      const under = page.locator("#wizard-pool-near-subterranean");
      // There at once, and working from a count of 0.
      await expect(page.locator("#wizard-pool-near-sea")).toBeVisible();
      await page.getByRole("button", { name: "Increase Subterranean Near (IV–V) Map Tiles" }).click();
      await expect(page.locator("#wizard-pool-near")).toHaveValue("1");
      await under.fill("3");
      await expect(page.locator("#wizard-pool-near")).toHaveValue("3");
      // A lower count takes them along; raised again, they are back.
      await page.locator("#wizard-pool-near").fill("1");
      await expect(under).toHaveValue("1");
      await page.locator("#wizard-pool-near").fill("3");
      await page.getByRole("button", { name: "Decrease Subterranean Near (IV–V) Map Tiles" }).click();
      await expect(under).toHaveValue("2");
      await page.locator("#wizard-pool-far").fill("1");
      await expect(page.locator("#wizard-pool-counts .wizard-terrains")).toHaveCount(1);
      await expect(next).toBeEnabled();
    },
    map: async () => {
      await page.locator("#wizard-map-starting").fill("2");
      await page.locator("#wizard-map-far").fill("2");
      // Only Near and Center Tiles come as Sea and Subterranean ones.
      await expect(page.locator("#wizard-map .wizard-terrains")).toHaveCount(2);
      await page.locator("#wizard-map-center").fill("2");
      await page.locator("#wizard-map-center-subterranean").fill("2");

      const near = page.locator('.wizard-count[data-tile="near"]');
      const sea = page.locator("#wizard-map-near-sea");
      const under = page.locator("#wizard-map-near-subterranean");
      await page.locator("#wizard-map-near").fill("2");
      await sea.fill("2");
      await under.fill("2");
      await expect(page.locator("#wizard-map-near")).toHaveValue("4");
      // The numbers change to multiples of the players along with their count.
      await near.getByRole("button", { name: "× Players" }).click();
      await expect(sea).toHaveValue("2P");
      await page.locator("#wizard-map-near").fill("3P");
      await expect(under).toHaveValue("P");
      await expect(next).toBeEnabled();
    },
  });
  const text = await editorText(page);
  expect(text).toContain(
    "Each player takes 1 random Far (II--III) Map Tile and 3 random Near (IV--V) Map Tiles, 2 of which must be Subterranean\n",
  );
  expect(text).toContain(
    [
      "  - 2 × Starting (I) Map Tiles",
      "  - 2 × Far (II--III) Map Tiles",
      "  - 3P × Near (IV--V) Map Tiles, 2P of which must be Sea and P Subterranean",
      "  - 2 × Subterranean Center (VI--VII) Map Tiles",
    ].join("\n"),
  );

  expect(errors, "the page reported errors on the Map Tile counts").toEqual([]);
});

test("the preview shows an optional part's placeholder until its pane is skipped", async ({ app }) => {
  const { page, errors } = app;
  // The scenario's text in the last build the preview asked for.
  const previewed = () =>
    page.evaluate(() => {
      const last = (globalThis.__stubEngineCalls ?? []).filter((call) => call.method === "Worker.compile").at(-1);
      return JSON.stringify(last?.args[0] ?? "");
    });
  await reachSetup(page);
  for (const [pane, after, part] of [
    ["pool", "map", "*Map Tile Pool:*"],
    ["conditions", "events", "== Defeat Conditions"],
    ["events", "rules", "== Timed Events"],
    ["rules", "maps", "== Additional Rules"],
  ]) {
    await moveTo(page, pane);
    await expect(page.locator("#wizard-next")).toHaveText("Skip");
    await expect.poll(previewed).toContain(part);
    await moveTo(page, after);
    await expect.poll(previewed).not.toContain(part);
  }

  expect(errors, "the page reported errors on the skipped panes").toEqual([]);
});

test("skipping panes 5 and 8 leaves their template text unchanged, skipping pane 7 drops its line; pane 4's defaults are written", async ({
  app,
}) => {
  const { page, errors } = app;
  await reachSetup(page);
  await runSetup(page);

  const template = await repoFile(page, templatePath("wizard", "en"));
  const expected = fillScenarioTemplate(template, {
    ...SKIPPED,
    name: NAME,
    category: "clash",
    rounds: 12,
    buildings: [],
    // Pane 4 is prefilled with actual values, so it is answered by default.
    income: { gold: 10, building_materials: 0, valuables: 0 },
    resources: { gold: 10, building_materials: 0, valuables: 0 },
  });
  await expect.poll(() => editorText(page)).toBe(expected);
  const text = await editorText(page);
  expect(text).toContain(String.raw`*Starting Resources:* 10~:gold:`);
  expect(text).toContain(String.raw`*Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:`);
  for (const placeholder of [
    '  - A "Few" :bronze: ...',
    "  - W × Starting (I) Map Tile",
    "  - Z × Center (VI--VII) Map Tile",
  ]) {
    expect(text, `a skipped pane changed ${placeholder}`).toContain(placeholder);
  }
  for (const gone of ["Map Tile Pool", "Defeat Conditions", "Timed Events", "Additional Rules"]) {
    expect(text, `a skipped pane still mentions ${gone}`).not.toContain(gone);
  }

  expect(errors, "the page reported errors while skipping the setup panes").toEqual([]);
});

test("victory replaces its placeholder; an empty defeat leaves no section", async ({ app }) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  await reachSetup(page);
  await runSetup(page, {
    conditions: async () => {
      await expect(page.locator("#wizard-victory")).toHaveAttribute("placeholder", "Take control of the enemy Town.");
      await expect(page.locator("#wizard-defeat")).toHaveAttribute(
        "placeholder",
        "At end of Round 12 the game ends in a draw.",
      );
      await expect(next).toHaveText("Skip");
      await page.locator("#wizard-victory").fill('Hold the "Obelisk" for 2 Rounds.\n\nOr take 100% of the Towns.');
      await expect(next).toHaveText("Next");
      await expect(next).toHaveClass(/\bprimary\b/);
    },
  });
  const text = await editorText(page);
  expect(text).toContain(
    '== Victory Conditions\n\n  Hold the "Obelisk" for 2 Rounds.\n\n  Or take 100% of the Towns.\n',
  );
  expect(text, "an empty defeat field left its section").not.toContain("Defeat Conditions");

  expect(errors, "the page reported errors on the victory and defeat pane").toEqual([]);
});

test("timed events list Rounds 2 to the chosen length, and only picked Rounds are written, in order", async ({
  app,
}) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  await openWizard(page);
  await answerBasics(page);
  await page.locator("#wizard-next").click(); // Skip the lore
  await page.locator("#wizard-rounds button[data-value='6']").click();
  await page.locator("#wizard-next").click();
  await runSetup(page, {
    events: async () => {
      await expect(next).toHaveText("Skip");
      const roundButtons = page.locator("#wizard-event-rounds button");
      await expect(roundButtons).toHaveCount(5);
      expect(await roundButtons.evaluateAll((buttons) => buttons.map((b) => b.textContent))).toEqual([
        "Round 2",
        "Round 3",
        "Round 4",
        "Round 5",
        "Round 6",
      ]);
      // Nothing is picked yet, so no field shows.
      await expect(page.locator("#wizard-events .wizard-event")).toHaveCount(0);
      await expect(next).toHaveText("Skip");

      // Picking a Round shows its field; a picked but empty field is no answer.
      const round = (n: number) =>
        page.locator("#wizard-event-rounds").getByRole("button", { name: `Round ${n}`, exact: true });
      const events = (n: number) => page.getByLabel(`Round ${n} events, one per line`);
      await round(5).click();
      await expect(events(5)).toBeVisible();
      await expect(next).toHaveText("Skip");
      await events(5).fill("Each player gains 1 :gold: & 2 :building_materials:\n\nThe Obelisk opens");
      await expect(next).toHaveText("Next");
      // From the keyboard, and the field lands before Round 5's, in order.
      await round(3).focus();
      await page.keyboard.press("Enter");
      await expect(round(3)).toHaveAttribute("aria-pressed", "true");
      await events(3).fill("Neutral Units move");
      expect(
        await page.locator("#wizard-events .wizard-event").evaluateAll((rows) => rows.map((r) => r.dataset.round)),
      ).toEqual(["3", "5"]);
      // Picked, typed into, then deselected: the field and its text are gone.
      await round(4).click();
      await events(4).fill("Never written");
      await round(4).click();
      await expect(events(4)).toHaveCount(0);
    },
  });
  const text = await editorText(page);
  expect(text).toContain(
    [
      "== Timed Events",
      "",
      "  *3rd Round:*",
      "  - Neutral Units move",
      "",
      "  *5th Round:*",
      "  - Each player gains 1~:gold: & 2~:building_materials:",
      "  - The Obelisk opens",
    ].join("\n"),
  );
  expect(text).not.toContain("Never written");
  expect(text).not.toContain("2nd Round:*\n  - Neutral");

  expect(errors, "the page reported errors on the timed events pane").toEqual([]);
});

test("lowering the length drops Timed Events rounds above it, together with their text", async ({ app }) => {
  const { page, errors } = app;
  await reachSetup(page); // 12 Rounds
  await moveTo(page, "events");
  const round = (n: number) =>
    page.locator("#wizard-event-rounds").getByRole("button", { name: `Round ${n}`, exact: true });
  const fields = page.locator("#wizard-events .wizard-event");
  await expect(page.locator("#wizard-event-rounds button")).toHaveCount(11);
  await round(3).click();
  await page.getByLabel("Round 3 events, one per line").fill("Kept");
  await round(10).click();
  await page.getByLabel("Round 10 events, one per line").fill("Dropped");
  await expect(fields).toHaveCount(2);

  await moveTo(page, "length", "back");
  await page.locator("#wizard-rounds button[data-value='8']").click();
  await moveTo(page, "events");
  await expect(page.locator("#wizard-event-rounds button")).toHaveCount(7);
  // Round 10 is gone entirely, with its text; Round 3 keeps its answer.
  await expect(round(10)).toHaveCount(0);
  await expect(fields).toHaveCount(1);
  await expect(page.getByLabel("Round 3 events, one per line")).toHaveValue("Kept");

  // Raised again, Round 10 comes back available but unpicked and empty.
  await moveTo(page, "length", "back");
  await page.locator("#wizard-rounds button[data-value='12']").click();
  await moveTo(page, "events");
  await expect(page.locator("#wizard-event-rounds button")).toHaveCount(11);
  await expect(round(10)).toHaveAttribute("aria-pressed", "false");
  await expect(fields).toHaveCount(1);
  await expect(page.getByLabel("Round 3 events, one per line")).toHaveValue("Kept");

  await moveTo(page, "maps");
  await page.locator("#wizard-next").click();
  await expect(page.locator("#editor-pane")).toBeVisible();
  const text = await editorText(page);
  expect(text).toContain("*3rd Round:*\n  - Kept\n");
  expect(text).not.toContain("Dropped");

  expect(errors, "the page reported errors while changing the length").toEqual([]);
});

test("inspiration chips land in Timed Events by click or drag, once a Round is picked", async ({ app }) => {
  const { page, errors } = app;
  await reachSetup(page);
  await moveTo(page, "events");
  await test.step("an inspiration chip clicked lands in the last-focused Round, and needs a Round picked first", async () => {
    const chip = page.locator("#wizard-chips .wizard-chip").first();
    const hint = page.locator("#wizard-chips-hint");
    const round = (n: number) =>
      page.locator("#wizard-event-rounds").getByRole("button", { name: `Round ${n}`, exact: true });

    await expect(page.locator("#wizard-chips .wizard-chip")).toHaveCount(3);
    // The chips draw their glyphs; the fields get the names.
    const glyph = page.locator("#wizard-chips .wizard-chip").nth(2).getByAltText(":artifact:").first();
    await expect(glyph).toBeVisible();
    expect(await glyph.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator("#wizard-chips")).not.toContainText(":");
    await chip.click();
    await expect(hint).toHaveText("Pick a Round first.");

    await round(3).click();
    await round(5).click();
    await page.getByLabel("Round 5 events, one per line").fill("Existing line");
    await page.getByLabel("Round 5 events, one per line").focus();
    await chip.click();
    await expect(page.getByLabel("Round 5 events, one per line")).toHaveValue(
      "Existing line\nRemove all Black Cubes from the map.",
    );
    await expect(page.getByLabel("Round 3 events, one per line")).toHaveValue("");

    // Focusing a different Round's field changes the click's target.
    await page.getByLabel("Round 3 events, one per line").focus();
    const chip2 = page.locator("#wizard-chips .wizard-chip").nth(1);
    await chip2.click();
    await expect(page.getByLabel("Round 3 events, one per line")).toHaveValue("All Heroes gain +1~:movement:.");
    await expect(page.getByLabel("Round 5 events, one per line")).toHaveValue(
      "Existing line\nRemove all Black Cubes from the map.",
    );
  });

  await test.step("dragging a chip onto two Rounds' fields lands it in both, without consuming it", async () => {
    const round = (n: number) =>
      page.locator("#wizard-event-rounds").getByRole("button", { name: `Round ${n}`, exact: true });
    await round(2).click();
    await round(4).click();

    /**
     * Simulates a native HTML5 drag-and-drop of a chip onto a textarea:
     * Playwright's mouse-based drag does not fire the DragEvents the chips
     * rely on, so the events are dispatched directly with a real DataTransfer.
     *
     * @param p
     * @param chipIndex
     * @param targetSelector
     */
    async function dragChip(p: Page, chipIndex: number, targetSelector: string): Promise<void> {
      await p.evaluate(
        ({ chipIndex, targetSelector }) => {
          const chip = document.querySelectorAll(".wizard-chip")[chipIndex]!;
          const target = document.querySelector(targetSelector)!;
          const dt = new DataTransfer();
          chip.dispatchEvent(new DragEvent("dragstart", { dataTransfer: dt, bubbles: true }));
          target.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true }));
          target.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
        },
        { chipIndex, targetSelector },
      );
    }

    await dragChip(page, 2, "#wizard-event-2");
    await dragChip(page, 2, "#wizard-event-4");
    await expect(page.locator("#wizard-event-2")).toHaveValue("Each player may Search (2) :artifact:.");
    await expect(page.locator("#wizard-event-4")).toHaveValue("Each player may Search (2) :artifact:.");
    // The chip itself is still there, ready to be dragged again.
    await expect(page.locator("#wizard-chips .wizard-chip").nth(2)).toBeVisible();
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("additional rules start at three fields, grow to eight, then show the limit note", async ({ app }) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  const add = page.locator("#wizard-rules-add");
  await reachSetup(page);
  await runSetup(page, {
    rules: async () => {
      await expect(next).toHaveText("Skip");
      const fields = page.locator("#wizard-rules textarea");
      await expect(fields).toHaveCount(3);
      await expect(page.getByLabel("Rule 1", { exact: true })).toBeVisible();
      await expect(page.locator("#wizard-pane-rules .hint").first()).toHaveText(/One rule per field\./);
      await expect(page.locator("#wizard-rules-limit")).toBeHidden();
      await expect(next).toHaveText("Skip");

      for (let n = 4; n <= 8; n++) {
        await add.click();
        await expect(fields).toHaveCount(n);
        await expect(page.getByLabel(`Rule ${n}`, { exact: true })).toBeFocused();
      }
      await expect(add).toBeHidden();
      await expect(page.locator("#wizard-rules-limit")).toBeVisible();
      await expect(page.locator("#wizard-rules-limit")).toHaveText(
        "That's the limit here. You can add more rules in the editor.",
      );

      await page.getByLabel("Rule 2", { exact: true }).fill("Heroes cannot enter the :gold: Mine & its Field");
      await page.getByLabel("Rule 8", { exact: true }).fill("The last rule");
      await expect(next).toHaveText("Next");
    },
  });
  expect(await editorText(page)).toContain(
    ["== Additional Rules", "", "  - Heroes cannot enter the :gold: Mine & its Field", "  - The last rule"].join("\n"),
  );

  expect(errors, "the page reported errors on the additional rules pane").toEqual([]);
});

test("rule chips fill the next empty rule field on click, or the field they are dropped on", async ({ app }) => {
  const { page, errors } = app;
  const chips = page.locator("#wizard-rule-chips .wizard-chip");
  const hint = page.locator("#wizard-rule-chips-hint");
  await reachSetup(page);
  await runSetup(page, {
    rules: async () => {
      await expect(chips).toHaveCount(3);
      await expect(chips.first()).toHaveText("Level VII Neutral Combats cannot be skipped.");
      await expect(hint).toHaveText("Drag a chip onto a rule field, or click one to fill the next empty field.");

      await page.getByLabel("Rule 1", { exact: true }).fill("My own rule");
      await chips.nth(0).click();
      await expect(page.getByLabel("Rule 2", { exact: true })).toHaveValue(
        "Level VII Neutral Combats cannot be skipped.",
      );
      await chips.nth(1).click();
      await chips.nth(2).click();
      // Three fields were full, so a fourth one opens for the chip.
      await expect(page.locator("#wizard-rules textarea")).toHaveCount(4);
      await expect(page.getByLabel("Rule 4", { exact: true })).toHaveValue(
        "*Obelisk:* Roll 1~:resource: or :treasure:.",
      );

      // Dropped on a field, a chip joins it.
      await page.evaluate(() => {
        const chip = document.querySelectorAll("#wizard-rule-chips .wizard-chip")[1]!;
        const target = document.querySelector("#wizard-rule-1")!;
        const dt = new DataTransfer();
        chip.dispatchEvent(new DragEvent("dragstart", { dataTransfer: dt, bubbles: true }));
        target.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true }));
        target.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
      });
      await expect(page.getByLabel("Rule 1", { exact: true })).toHaveValue(
        "My own rule You cannot recruit a Secondary Hero.",
      );

      // With all eight fields full, a click has nowhere to go.
      for (let n = 5; n <= 8; n++) await chips.nth(0).click();
      await expect(page.locator("#wizard-rules textarea")).toHaveCount(8);
      await chips.nth(1).click();
      await expect(hint).toHaveText("Every field holds a rule. Clear one, or add the rest in the editor.");
      await expect(page.locator("#wizard-next")).toHaveText("Next");
    },
  });
  expect(await editorText(page)).toContain("  - *Obelisk:* Roll 1~:resource: or :treasure:.");

  expect(errors, "the page reported errors using the rule chips").toEqual([]);
});

test("uploaded maps appear in the wizard, the popover, and as captioned #map blocks", async ({ app }) => {
  const { page, errors } = app;
  const next = page.locator("#wizard-next");
  const rows = page.locator("#wizard-maps-names .upload-map");
  await reachSetup(page);
  await runSetup(page, {
    maps: async () => {
      await expect(next).toHaveText("Skip and create");
      await page
        .locator("#wizard-maps")
        .setInputFiles([fakeFile("Layout_2p.png"), fakeFile("layout-3-4p.png"), fakeFile("spare_6p.png")]);
      await expect(rows).toHaveCount(3);
      // The wizard's maps field gives the popover's own experience: preview,
      // the staged filename (renamable) and the player-count ticks.
      await expect(rows.first().locator("img.upload-preview")).toHaveAttribute("src", /^blob:/);
      await expect(rows.nth(0).locator(".upload-rename")).toHaveValue(`${SLUG}_2p.png`);
      await expect(rows.nth(1).locator(".upload-rename")).toHaveValue(`${SLUG}_3-4p.png`);
      await expect(rows.nth(0).locator(".upload-player:checked")).toHaveCount(1);
      await expect(rows.nth(1).locator(".upload-player:checked")).toHaveCount(2);
      await expect(next).toHaveText("Create scenario");
      await expect(next).toHaveClass(/\bprimary\b/);

      await page.getByRole("button", { name: "Remove layout 3" }).click();
      await expect(rows).toHaveCount(2);
    },
  });

  const expected = fillScenarioTemplate(await repoFile(page, templatePath("wizard", "en")), {
    ...SKIPPED,
    name: NAME,
    category: "clash",
    rounds: 12,
    buildings: [],
    // Pane 4 is prefilled with actual values, so it is answered by default.
    income: { gold: 10, building_materials: 0, valuables: 0 },
    resources: { gold: 10, building_materials: 0, valuables: 0 },
    maps: [
      { path: `assets/maps/${SLUG}_2p.png`, counts: [2] },
      { path: `assets/maps/${SLUG}_3-4p.png`, counts: [3, 4] },
    ],
  });
  await expect.poll(() => editorText(page)).toBe(expected);
  const text = await editorText(page);
  expect(
    text.endsWith(
      [
        "#pagebreak()",
        `#map("${SLUG}_2p.png", width: 12.6cm, at: (10.5cm, 14cm), caption: [2-PLAYER SCENARIO])`,
        "",
        "#pagebreak()",
        `#map("${SLUG}_3-4p.png", width: 12.6cm, at: (10.5cm, 14cm), caption: [3/4-PLAYER SCENARIO])`,
        "",
      ].join("\n"),
    ),
    "the map blocks are not at the end of the file",
  ).toBe(true);

  // The popover stages each map under the name the file references.
  await page.locator("#upload-open").click();
  const popoverRows = page.locator("#upload-maps-names .upload-map");
  await expect(popoverRows).toHaveCount(2);
  await expect(popoverRows.nth(0).locator(".upload-rename")).toHaveValue(`${SLUG}_2p.png`);
  await expect(popoverRows.nth(1).locator(".upload-rename")).toHaveValue(`${SLUG}_3-4p.png`);
  await expect(popoverRows.nth(1).locator(".upload-player:checked")).toHaveCount(2);
  await expect(page.locator("#upload-maps-status")).not.toHaveClass(/bad/);

  expect(errors, "the page reported errors while staging the maps").toEqual([]);
});

test("a seventh map is refused", async ({ app }) => {
  const { page, errors } = app;
  const rows = page.locator("#wizard-maps-names .upload-map");
  const status = page.locator("#wizard-maps-status");
  await reachSetup(page);
  await moveTo(page, "maps");
  await page.locator("#wizard-maps").setInputFiles([1, 2, 3, 4].map((n) => fakeFile(`map_${n}p.png`)));
  await expect(rows).toHaveCount(4);
  await page.locator("#wizard-maps").setInputFiles([fakeFile("map_5p.png"), fakeFile("map_6p.png")]);
  await expect(rows).toHaveCount(6);
  await expect(status).not.toHaveClass(/bad/);

  await page.locator("#wizard-maps").setInputFiles(fakeFile("map.png"));
  await expect(status).toHaveClass(/bad/);
  await expect(status).toHaveText("That makes 7 layouts, more than the 6-player limit. None were added.");
  await expect(rows).toHaveCount(6);

  // A file that is not PNG is refused too.
  await page.getByRole("button", { name: "Remove layout 6" }).click();
  await page.locator("#wizard-maps").setInputFiles(fakeFile("map.jpg", "image/jpeg"));
  await expect(status).toHaveClass(/bad/);
  await expect(rows).toHaveCount(5);

  expect(errors, "the page reported errors while refusing maps").toEqual([]);
});

test("a full run through all twelve panes produces a file with no answered placeholder left", async ({ app }) => {
  const { page, errors } = app;
  await openWizard(page);
  await answerBasics(page, { author: "Full Run", header: fakeFile("cover.png") });
  await page.locator("#wizard-lore").fill("A long night falls.");
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-rounds button[data-value='5']").click();
  await page.locator("#wizard-players button[data-value='2']").click();
  await page.locator("#wizard-next").click();
  await runSetup(page, {
    resources: async () => {
      await page.getByLabel("Starting Gold", { exact: true }).fill("20");
    },
    units: async () => {},
    buildings: async () => {
      await page.getByLabel("Citadel").check();
    },
    pool: async () => {
      await page.locator("#wizard-pool-near").fill("1");
    },
    map: async () => {
      await page
        .locator('.wizard-count[data-tile="starting"] .wizard-tile-mode')
        .getByRole("button", { name: "× Players" })
        .click();
      await page.locator("#wizard-map-center").fill("1");
    },
    conditions: async () => {
      await page.locator("#wizard-victory").fill("Take the enemy Town.");
      await page.locator("#wizard-defeat").fill("Lose your Town.");
    },
    events: async () => {
      await page.locator("#wizard-event-rounds").getByRole("button", { name: "Round 4", exact: true }).click();
      await page.getByLabel("Round 4 events, one per line").fill("Reinforcements arrive");
    },
    rules: async () => {
      await page.getByLabel("Rule 1", { exact: true }).fill("No Spells");
    },
    maps: async () => {
      await page.locator("#wizard-maps").setInputFiles([fakeFile("a_2p.png")]);
      await expect(page.locator("#wizard-next")).toHaveText("Create scenario");
    },
  });

  const expected = fillScenarioTemplate(await repoFile(page, templatePath("wizard", "en")), {
    name: NAME,
    category: "clash",
    author: "Full Run",
    headerImage: `assets/images/${SLUG}.png`,
    lore: "A long night falls.",
    rounds: 5,
    playerCounts: [2],
    income: { gold: 10, building_materials: 0, valuables: 0 },
    resources: { gold: 20, building_materials: 0, valuables: 0 },
    startingUnits: [
      String.raw`A "Pack" of the cheapest :bronze: Units`,
      String.raw`A "Few" of the most expensive :bronze: Units`,
    ].join("\n"),
    buildings: ["citadel"],
    tilePool: { far: 0, near: 1 },
    mapSetup: { starting: { perPlayer: 1 }, far: 0, near: 0, center: 1 },
    victory: "Take the enemy Town.",
    defeat: "Lose your Town.",
    timedEvents: [{ round: 4, text: "Reinforcements arrive" }],
    rules: ["No Spells"],
    maps: [{ path: `assets/maps/${SLUG}_2p.png`, counts: [2] }],
  });
  await expect.poll(() => editorText(page)).toBe(expected);
  const text = await editorText(page);
  expect(text, "an answered placeholder is left").not.toContain("...");
  for (const placeholder of ["X~:gold:", "A~:gold:", "Near/Far", "W ×", "your_map.png", "images/title.png"]) {
    expect(text, `${placeholder} is left`).not.toContain(placeholder);
  }
  const draft = await page.evaluate(
    (path) => localStorage.getItem(`wasm-scenario-builder:draft:${path}`),
    `draft-scenarios/clash/${SLUG}.typ`,
  );
  expect(draft).toBe(expected);

  await page.locator("#upload-open").click();
  await expect(page.locator("#upload-header-name")).toHaveValue(`${SLUG}.png`);
  await expect(page.locator("#upload-maps-names .upload-map")).toHaveCount(1);

  expect(errors, "the page reported errors in the full run").toEqual([]);
});

/**
 * Simulates dropping files onto a drop zone, the way a browser would fire
 * dragenter/dragover/drop with a real DataTransfer carrying Files —
 * Playwright's mouse-based drag does not produce these on its own.
 *
 * @param page
 * @param zoneSelector
 * @param files
 */
async function dropFiles(
  page: Page,
  zoneSelector: string,
  files: { name: string; mimeType?: string }[],
): Promise<void> {
  await page.evaluate(
    ({ zoneSelector, files }) => {
      const zone = document.querySelector(zoneSelector)!;
      const dt = new DataTransfer();
      for (const f of files)
        dt.items.add(new File(["not really an image"], f.name, { type: f.mimeType ?? "image/png" }));
      const opts = { dataTransfer: dt, bubbles: true, cancelable: true };
      zone.dispatchEvent(new DragEvent("dragenter", opts));
      zone.dispatchEvent(new DragEvent("dragover", opts));
      zone.dispatchEvent(new DragEvent("drop", opts));
    },
    { zoneSelector, files },
  );
}

test("a file dropped on the wizard's header field and maps field stages it, the same as picking it", async ({
  app,
}) => {
  const { page, errors } = app;
  await openWizard(page);
  // Filled without clicking Next, so pane 1 (and its header field) stays visible.
  await page.locator("#wizard-name").fill(NAME);
  await page.locator("#wizard-category").getByLabel("Clash").check();
  await dropFiles(page, "#wizard-header-field", [{ name: "Dropped Header.png" }]);
  await expect(page.locator("#wizard-header-card")).toBeVisible();
  await expect(page.locator("#wizard-header-preview")).toHaveAttribute("src", /^blob:/);
  await expect(page.locator("#wizard-header-name")).toHaveValue(`${SLUG}.png`);

  await page.locator("#wizard-next").click();
  await page.locator("#wizard-next").click(); // Skip the lore
  await page.locator("#wizard-rounds button[data-value='12']").click();
  await page.locator("#wizard-next").click();
  await moveTo(page, "maps");
  await dropFiles(page, "#wizard-maps-field", [{ name: "dropped_2p.png" }]);
  const rows = page.locator("#wizard-maps-names .upload-map");
  await expect(rows).toHaveCount(1);
  await expect(rows.first().locator(".upload-rename")).toHaveValue(`${SLUG}_2p.png`);
  await expect(rows.first().locator(".upload-player:checked")).toHaveCount(1);

  expect(errors, "the page reported errors dropping files on the wizard").toEqual([]);
});

test("a header picture is picked from the book's own, and loads only once the picker shows it", async ({ app }) => {
  const { page, errors } = app;
  const loaded: string[] = [];
  const heroes = new Set<string>();
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.includes("/assets/images/")) loaded.push(path.split("/").pop() ?? "");
    if (path.includes("/assets/images/heroes/")) heroes.add(path.split("/").pop() ?? "");
  });
  await openWizard(page);
  await page.locator("#wizard-name").fill(NAME);
  await page.locator("#wizard-category").getByLabel("Clash").check();
  const dialog = page.locator("#header-picture-dialog");
  const picked = page.locator("#wizard-header-picked");

  await test.step("no picture loads before the picker opens, and only those near the view after", async () => {
    expect(loaded).toEqual([]);
    await page.locator("#wizard-header-pick").click();
    await expect(dialog.getByRole("button", { name: "Air Magic" })).toBeVisible();
    await expect.poll(() => loaded).toContain("air_magic.png");
    await page.waitForLoadState("networkidle");
    expect(loaded, "a picture far below the view was loaded").not.toContain("weakness.png");
    await dialog.getByRole("button", { name: "Weakness" }).scrollIntoViewIfNeeded();
    await expect.poll(() => loaded).toContain("weakness.png");
  });

  await test.step("the search narrows the list, and Enter in it keeps the dialog open", async () => {
    await page.locator("#header-picture-search").fill("town");
    await page.keyboard.press("Enter");
    await expect(dialog.locator("[aria-pressed]")).toHaveCount(1);
    await dialog.getByRole("button", { name: "Town Portal" }).click();
    await expect(dialog).toBeHidden();
    await expect(picked).toContainText("Town Portal");
    await expect(picked.locator("img")).toHaveJSProperty("naturalWidth", 274);
  });

  await test.step("an upload takes the picture's place, and a picture the upload's", async () => {
    await page.locator("#wizard-header").setInputFiles(fakeFile("cover.png"));
    await expect(page.locator("#wizard-header-card")).toBeVisible();
    await expect(picked).toHaveCount(0);
    await page.locator("#wizard-header-pick").click();
    await dialog.getByRole("button", { name: "Bless" }).click();
    await expect(picked).toContainText("Bless");
    await expect(page.locator("#wizard-header-card")).toBeHidden();
  });

  await test.step("the picture can be removed", async () => {
    await page.locator("#wizard-header-picked-remove").click();
    await expect(picked).toHaveCount(0);
    await page.locator("#wizard-header-pick").click();
    await dialog.getByRole("button", { name: "Bless" }).click();
  });

  await test.step("the heroes load once their tab opens, and a search finds them from the other tab", async () => {
    expect([...heroes]).toEqual([]);
    await page.locator("#wizard-header-pick").click();
    await page.locator("#header-picture-search").fill("crag");
    await dialog.getByRole("button", { name: "Show Heroes" }).click();
    await expect(dialog.getByRole("tab", { name: "Heroes" })).toHaveAttribute("aria-selected", "true");
    await dialog.getByRole("button", { name: "Crag Hack" }).click();
    await expect(picked).toContainText("Crag Hack");
    expect([...heroes]).toEqual(["crag_hack.png"]);
    await page.locator("#wizard-header-pick").click();
    await dialog.getByRole("tab", { name: "Skills & spells" }).press("ArrowRight");
    await expect(dialog.getByRole("tab", { name: "Heroes" })).toBeFocused();
    await expect(dialog.getByRole("button", { name: "Crag Hack" })).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: "Catherine" }).click();
  });

  await test.step("the scenario names the picture, and nothing is staged for it", async () => {
    await page.locator("#wizard-next").click();
    await page.locator("#wizard-next").click(); // Skip the lore
    await page.locator("#wizard-rounds button[data-value='12']").click();
    await page.locator("#wizard-next").click();
    await moveTo(page, "maps");
    await page.locator("#wizard-next").click();
    await expect(page.locator("#editor-pane")).toBeVisible();
    await expect.poll(() => editorText(page)).toContain('image: "images/heroes/catherine.png"');
    expect(await page.evaluate(() => window.__state!.uploadedFiles.size)).toBe(0);
  });

  expect(errors, "the page reported errors while picking a header picture").toEqual([]);
});

test("the Maps & images dialog offers the picker too, and writes the choice into the scenario", async ({ app }) => {
  const { page, errors } = app;
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill("Pick Probe");
  await page.locator("#go").click();
  await expect(page.locator("#editor-pane")).toBeVisible();
  await page.locator("#upload-open").click();
  await page.locator("#upload-panel-tab-header").click();
  const uploads = page.locator("#upload-dialog");
  const pictures = page.locator("#header-picture-dialog");
  const picked = page.locator("#upload-header-picked");

  await test.step("a picked picture goes into the header, and no file is staged", async () => {
    await page.locator("#upload-header-pick").click();
    await pictures.getByRole("button", { name: "Bless" }).click();
    await expect(pictures).toBeHidden();
    await expect(uploads).toBeVisible();
    await expect(picked).toContainText("Bless");
    expect(await editorText(page)).toContain('image: "images/spells/bless.png"');
    expect(await page.evaluate(() => window.__state?.uploadedFiles.size)).toBe(0);
  });

  await test.step("an upload takes its place, and the scenario follows its name", async () => {
    await page.locator("#upload-header").setInputFiles(fakeFile("cover.png"));
    await expect(picked).toHaveCount(0);
    expect(await editorText(page)).toContain('image: "images/pick_probe.png"');
    await page.locator("#upload-header-name").fill("night.png");
    await expect.poll(() => editorText(page)).toContain('image: "images/night.png"');
  });

  await test.step("a picture takes the upload's place", async () => {
    await page.locator("#upload-header-pick").click();
    await pictures.getByRole("button", { name: "Earthquake" }).click();
    await expect(picked).toContainText("Earthquake");
    await expect(page.locator("#upload-header-card")).toBeHidden();
    expect(await editorText(page)).toContain('image: "images/spells/earthquake.png"');
    expect(await page.evaluate(() => window.__state?.uploadedFiles.size)).toBe(0);
  });

  await test.step("an image the contributor wrote stays when a file is added", async () => {
    const own = (await editorText(page)).replace("images/spells/earthquake.png", "images/dragon.png");
    await setEditorText(page, own);
    await expect(picked).toHaveCount(0);
    await page.locator("#upload-header").setInputFiles(fakeFile("cover.png"));
    await expect(page.locator("#upload-header-card")).toBeVisible();
    expect(await editorText(page)).toBe(own);
  });

  expect(errors, "the page reported errors while picking in the dialog").toEqual([]);
});

test("a file dropped on the upload popover's own header and map fields stages it", async ({ app }) => {
  const { page, errors } = app;
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill("Drop Probe");
  await page.locator("#go").click();
  await expect(page.locator("#editor-pane")).toBeVisible();
  await page.locator("#upload-open").click();
  await expect(page.locator("#upload-dialog")).toBeVisible();
  await page.locator("#upload-panel-tab-header").click();

  await dropFiles(page, "#upload-header-field", [{ name: "Cover.png" }]);
  await expect(page.locator("#upload-header-card")).toBeVisible();
  await expect(page.locator("#upload-header-preview")).toHaveAttribute("src", /^blob:/);

  await dropFiles(page, "#upload-maps-field", [{ name: "layout_3p.png" }]);
  const rows = page.locator("#upload-maps-names .upload-map");
  await expect(rows).toHaveCount(1);
  await expect(rows.first().locator(".upload-player:checked")).toHaveCount(1);

  expect(errors, "the page reported errors dropping files on the popover").toEqual([]);
});

test("map captions: a layout for every player count gets the Scenario layout caption, others the N-PLAYER caption", async ({
  app,
}) => {
  const { page, errors } = app;
  await reachSetup(page);
  await runSetup(page, {
    maps: async () => {
      await page.locator("#wizard-maps").setInputFiles([fakeFile("whole_map.png"), fakeFile("split_2-3p.png")]);
    },
  });
  const text = await editorText(page);
  expect(text).toContain(`#map("${SLUG}.png", width: 12.6cm, at: (10.5cm, 14cm), caption: [SCENARIO MAP LAYOUT])`);
  expect(text).toContain(`#map("${SLUG}_2-3p.png", width: 12.6cm, at: (10.5cm, 14cm), caption: [2/3-PLAYER SCENARIO])`);

  expect(errors, "the page reported errors on map captions").toEqual([]);
});

test("the map editor link opens in a new tab from the wizard's hint and the popover's hint", async ({ app }) => {
  const { page, errors } = app;
  await reachSetup(page);
  await moveTo(page, "maps");
  const wizardLink = page.locator("#wizard-pane-maps .hint a");
  await expect(wizardLink).toHaveAttribute("href", MAP_EDITOR_URL);
  await expect(wizardLink).toHaveAttribute("target", "_blank");
  await expect(wizardLink).toHaveAttribute("rel", "noopener");
  const color = await wizardLink.evaluate((a) => getComputedStyle(a).color);
  expect(color, "the link keeps the browser's default blue").not.toBe("rgb(0, 0, 238)");

  await page.locator("#wizard-next").click();
  await expect(page.locator("#editor-pane")).toBeVisible();
  await page.locator("#upload-open").click();
  const popoverLink = page.locator("#upload-maps-status a");
  await expect(popoverLink).toHaveAttribute("href", MAP_EDITOR_URL);
  await expect(popoverLink).toHaveAttribute("target", "_blank");
  await expect(popoverLink).toHaveAttribute("rel", "noopener");
  // Drawn in the accent, like the wizard's link, not the browser's default link blue.
  const accent = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--accent)";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(popoverLink).toHaveCSS("color", accent);

  expect(errors, "the page reported errors checking the map editor link").toEqual([]);
});

test("the phrasebook lists the chosen game mode's own wording first", async ({ app }) => {
  const { page, errors } = app;
  await reachSetup(page);
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  const first = dialog.getByRole("listbox", { name: "Results" }).getByRole("option").first();
  await moveTo(page, "conditions");
  const wording: string[] = [];
  for (const [mode, category] of [
    ["Clash", "clash"],
    ["Coop", "coops"],
  ]) {
    while (!(await page.locator("#wizard-category").isVisible())) await page.locator("#wizard-back").click();
    await page.locator("#wizard-category").getByLabel(mode).check();
    await moveTo(page, "conditions");
    expect(await page.evaluate(() => window.__state?.wizard.fields.category)).toBe(category);
    await page.locator("#wizard-victory-phrasebook").click();
    await expect(first).toBeVisible();
    wording.push((await first.textContent()) ?? "");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
  expect(wording[0]).toContain("Arcane Artillery");
  expect(wording[1]).toContain("Close to Enemies");
  expect(errors, "the page reported errors listing by game mode").toEqual([]);
});

test("the phrasebook adds Starting Units, one line each", async ({ app }) => {
  const { page, errors } = app;
  await reachSetup(page);
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  const results = dialog.getByRole("listbox", { name: "Results" }).getByRole("option");
  await runSetup(page, {
    units: async () => {
      const units = page.locator("#wizard-units");
      await units.fill("My own Unit");
      await page.locator("#wizard-units-phrasebook").click();
      await expect(dialog.locator("#phrasebook-section")).toHaveText("Starting Units");
      await expect(results.first()).toContainText("Add to Starting units");
      await dialog.locator("#phrasebook-search").fill("few cheapest silver");
      await results.first().click();
      await expect(units).toHaveValue('My own Unit\nA "Few" of the cheapest :silver: Units');
      await expect(units).toBeFocused();
    },
  });
  expect(await editorText(page)).toContain(
    '*Starting Units:*\n  - My own Unit\n  - A "Few" of the cheapest :silver: Units\n',
  );
  expect(errors, "the page reported errors picking Units").toEqual([]);
});

test("the phrasebook writes victory and defeat conditions as paragraphs, with their glyphs and markup", async ({
  app,
}) => {
  const { page, errors } = app;
  await reachSetup(page);
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  const results = dialog.getByRole("listbox", { name: "Results" }).getByRole("option");
  await runSetup(page, {
    conditions: async () => {
      const victory = page.locator("#wizard-victory");
      await victory.fill("My own condition.");
      await page.locator("#wizard-victory-phrasebook").click();
      await expect(dialog.locator("#phrasebook-section")).toHaveText("Victory Conditions");
      await expect(results.first()).toContainText("Add to Victory conditions");
      await dialog.locator("#phrasebook-search").fill("flagged all 6 obelisks");
      await results.first().click();
      await expect(victory).toHaveValue(/^My own condition\.\n\nOne player has flagged all 6 Obelisks\. _That .*_$/);
      await expect(victory).toBeFocused();

      await page.locator("#wizard-defeat-phrasebook").click();
      await expect(dialog.locator("#phrasebook-section")).toHaveText("Defeat Conditions");
      await dialog.locator("#phrasebook-search").fill("surrendering costs");
      await expect(results.first()).toContainText("Add to Defeat conditions");
      await results.first().click();
      await expect(page.locator("#wizard-defeat")).toHaveValue(/^You lose .*10~:gold:/);
      await expect(page.locator("#wizard-defeat")).toBeFocused();
    },
  });
  const text = await editorText(page);
  expect(text).toMatch(/== Victory Conditions\n\n {2}My own condition\.\n\n {2}One player .* _That .*_\n/);
  expect(text).toMatch(/== Defeat Conditions\n\n {2}You lose .*10~:gold:/);
  expect(errors, "the page reported errors picking conditions").toEqual([]);
});

test("the phrasebook button writes into the pane's fields, on the pane's section", async ({ app }) => {
  const { page, errors } = app;
  await reachSetup(page);
  await moveTo(page, "events");
  const dialog = page.getByRole("dialog", { name: "Phrasebook" });
  const section = dialog.locator("#phrasebook-section");
  const search = dialog.locator("#phrasebook-search");
  const results = dialog.getByRole("listbox", { name: "Results" }).getByRole("option");

  await test.step("Timed Events needs a Round first", async () => {
    await page.locator("#wizard-chips-phrasebook").click();
    await expect(page.locator("#wizard-chips-hint")).toHaveText("Pick a Round first.");
    await expect(dialog).toBeHidden();
  });

  await test.step("it opens on Timed Events and adds a line to the target Round", async () => {
    const rounds = page.locator("#wizard-event-rounds");
    await rounds.getByRole("button", { name: "Round 3", exact: true }).click();
    const field = page.getByLabel("Round 3 events, one per line");
    await field.fill("Existing line");
    await page.locator("#wizard-chips-phrasebook").click();
    await expect(section).toHaveText("Timed Events");
    await expect(results.first()).toContainText("Add to Round 3");
    await search.fill("cubes");
    await search.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(field).toHaveValue(/^Existing line\n[^-\n][^\n]*$/);
    await expect(field).toBeFocused();
  });

  await test.step("cancelling returns the focus to the button", async () => {
    await page.locator("#wizard-chips-phrasebook").click();
    await expect(search).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.locator("#wizard-chips-phrasebook")).toBeFocused();
  });

  await test.step("it opens on Additional Rules and fills the empty field, then a new one", async () => {
    await moveTo(page, "rules");
    await page.getByLabel("Rule 1", { exact: true }).fill("My own rule");
    await page.locator("#wizard-rule-chips-phrasebook").click();
    await expect(section).toHaveText("Additional Rules");
    // The other pane's search is gone.
    await expect(search).toHaveValue("");
    await expect(results.first()).toContainText("Add to Rule 2");
    await search.press("Enter");
    await expect(page.getByLabel("Rule 2", { exact: true })).toHaveValue(/^[^-]/);
    await expect(page.getByLabel("Rule 2", { exact: true })).toBeFocused();
    await page.getByLabel("Rule 3", { exact: true }).fill("Third");
    await page.locator("#wizard-rule-chips-phrasebook").click();
    await expect(results.first()).toContainText("Add to Rule 4");
    await results.first().click();
    await expect(page.getByLabel("Rule 4", { exact: true })).toHaveValue(/^[^-]/);
    await expect(page.getByLabel("Rule 4", { exact: true })).toBeFocused();
  });

  await test.step("with every field full it does not open", async () => {
    for (let n = 5; n <= 8; n++) await page.locator("#wizard-rules-add").click();
    for (let n = 5; n <= 8; n++) await page.getByLabel(`Rule ${n}`, { exact: true }).fill(`Rule ${n}`);
    await page.locator("#wizard-rule-chips-phrasebook").click();
    await expect(page.locator("#wizard-rule-chips-hint")).toHaveText(
      "Every field holds a rule. Clear one, or add the rest in the editor.",
    );
    await expect(dialog).toBeHidden();
  });

  expect(errors, "the page reported errors using the phrasebook from the wizard").toEqual([]);
});
