// Tier 2. URL awareness: "#/drafts/<name>" reopens a local autosave, an
// address that matches nothing is dropped, and opening a scenario writes its
// address. Signed out, so only local autosaves can match.

import type { Page } from "@playwright/test";

import { editorText, setEditorText } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, openCreate, test } from "./fixtures.ts";

// The fixture options Playwright reads a [value, options] tuple's second element as.
const FIXTURE_OPTION = { scope: "test", option: true } as const;

const DRAFT_PATH = "draft-scenarios/clash/route_probe.typ";
const DRAFT_TEXT = "% route probe draft\n";

test("a drafts address reopens the local autosave", async ({ app }) => {
  const { page } = app;
  await page.evaluate(
    ([path, text]) => {
      localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text);
    },
    [DRAFT_PATH, DRAFT_TEXT],
  );
  await page.goto("/web/app/#/drafts/clash/route_probe");
  await page.reload();

  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#welcome")).toBeHidden();
  const value = await editorText(page);
  expect(value).toBe(DRAFT_TEXT);
  expect(new URL(page.url()).hash).toBe("#/drafts/clash/route_probe");
});

test("the same file name in another category is a different address", async ({ app }) => {
  const { page } = app;
  await page.evaluate(
    ([path, text]) => {
      localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text);
    },
    [DRAFT_PATH, DRAFT_TEXT],
  );
  await page.goto("/web/app/#/drafts/coops/route_probe");
  await page.reload();

  await expect(page.locator("#welcome")).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
});

test("an address that matches nothing is dropped", async ({ app }) => {
  const { page } = app;
  await page.goto("/web/app/#/drafts/clash/does_not_exist");
  await page.reload();

  await expect(page.locator("#welcome")).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
});

test("an updates address is dropped when signed out", async ({ app }) => {
  const { page } = app;
  await page.goto("/web/app/#/updates/clash/gold_rush");
  await page.reload();

  await expect(page.locator("#welcome")).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
});

test("starting a new scenario writes its address", async ({ app }) => {
  const { page } = app;
  await page.locator('[data-category="clash"]').click();
  await page.locator("#scenario-name").fill("Route Probe");
  await page.locator("#go").click();

  await expect(page.locator("#workspace")).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe("#/drafts/clash/route_probe");
});

/**
 * Opens a new blank Clash scenario named "Route Probe", signed out.
 */
async function openBlankClash(page: Page): Promise<void> {
  await page.locator('[data-category="clash"]').click();
  await page.locator("#scenario-name").fill("Route Probe");
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
}

/**
 * @returns the autosave stored for that path
 */
function storedDraft(page: Page, path: string): Promise<string | null> {
  return page.evaluate((p) => localStorage.getItem(`wasm-scenario-builder:draft:${p}`), path);
}

const CLASH_PATH = "draft-scenarios/clash/route_probe.typ";
const COOPS_PATH = "draft-scenarios/coops/route_probe.typ";

test("changing the category before saving moves the autosave and the address", async ({ app }) => {
  const { page } = app;
  await openBlankClash(page);
  const category = page.locator("#scenario-category");
  await expect(category).toHaveValue("clash");
  await expect(category).toBeEnabled();
  expect(await editorText(page)).toContain("[Clash Scenario]");

  await category.selectOption("coops");

  await expect.poll(() => new URL(page.url()).hash).toBe("#/drafts/coops/route_probe");
  const text = await editorText(page);
  // The standard heading kind follows the category.
  expect(text).toContain("[Cooperative Scenario]");
  expect(text).not.toContain("[Clash Scenario]");
  expect(await storedDraft(page, CLASH_PATH)).toBeNull();
  expect(await storedDraft(page, COOPS_PATH)).toBe(text);
  await expect(page.locator("#category-note")).toBeHidden();

  await page.reload();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#scenario-category")).toHaveValue("coops");
  expect(await editorText(page)).toBe(text);
  expect(new URL(page.url()).hash).toBe("#/drafts/coops/route_probe");
});

test("a hand-written heading kind survives a category change", async ({ app }) => {
  const { page } = app;
  await openBlankClash(page);
  await setEditorText(page, (await editorText(page)).replace("[Clash Scenario]", "[Clash/Alliance Scenario]"));

  await page.locator("#scenario-category").selectOption("coops");

  await expect.poll(() => new URL(page.url()).hash).toBe("#/drafts/coops/route_probe");
  const text = await editorText(page);
  expect(text).toContain("[Clash/Alliance Scenario]");
  expect(await storedDraft(page, COOPS_PATH)).toBe(text);
});

test("a category change is refused when a local draft already sits there", async ({ app }) => {
  const { page } = app;
  const theirs = "% another draft of the same name\n";
  await page.evaluate(
    ([path, text]) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text),
    [COOPS_PATH, theirs],
  );
  await openBlankClash(page);
  const mine = await editorText(page);

  await page.locator("#scenario-category").selectOption("coops");

  await expect(page.locator("#scenario-category")).toHaveValue("clash");
  await expect(page.locator("#category-note")).toBeVisible();
  await expect(page.locator("#category-note")).toHaveText(
    "You already have a local draft with this name under Coop. Rename it or open that draft instead.",
  );
  expect(await editorText(page)).toBe(mine);
  expect(await storedDraft(page, COOPS_PATH)).toBe(theirs);
  expect(await storedDraft(page, CLASH_PATH)).toBe(mine);
  expect(new URL(page.url()).hash).toBe("#/drafts/clash/route_probe");
});

test("the category cannot move until the new scenario's text is in the editor", async ({ app }) => {
  const { page } = app;
  let release: () => void = () => {};
  const held = new Promise((resolve) => {
    release = () => resolve(undefined);
  });
  await page.route("**/templates/default.typ", async (route) => {
    await held;
    await route.continue();
  });

  await page.locator('[data-category="clash"]').click();
  await page.locator("#scenario-name").fill("Route Probe");
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText("Loading…");
  await expect(page.locator("#scenario-category")).toHaveValue("clash");
  await expect(page.locator("#scenario-category")).toBeDisabled();

  release();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  await expect(page.locator("#scenario-category")).toBeEnabled();
});

test("a category change is refused when the storage cannot take the moved copy", async ({ app }) => {
  const { page } = app;
  await openBlankClash(page);
  const mine = await editorText(page);
  // A full storage, for the new key only: the flush under the old key still lands.
  await page.evaluate((path) => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === `wasm-scenario-builder:draft:${path}`) throw new DOMException("full", "QuotaExceededError");
      return setItem.call(this, key, value);
    };
  }, COOPS_PATH);

  await page.locator("#scenario-category").selectOption("coops");

  await expect(page.locator("#scenario-category")).toHaveValue("clash");
  await expect(page.locator("#category-note")).toHaveText(
    "Could not move the scenario: this browser's storage is full.",
  );
  expect(await editorText(page)).toBe(mine);
  expect(await storedDraft(page, CLASH_PATH)).toBe(mine);
  expect(await storedDraft(page, COOPS_PATH)).toBeNull();
  expect(new URL(page.url()).hash).toBe("#/drafts/clash/route_probe");
});

test("the sign-in round trip reopens at the moved path", async ({ app }) => {
  const { page } = app;
  await openBlankClash(page);
  await page.locator("#scenario-category").selectOption("campaigns");
  await expect.poll(() => new URL(page.url()).hash).toBe("#/drafts/campaigns/route_probe");
  const text = await editorText(page);

  // GitHub itself is never reached: its authorize page answers blank, and the
  // way back is a plain load of the app, as a sign-in that was abandoned.
  await page.route("https://github.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>GitHub</title>" }),
  );
  await page.locator("#github-signin").click();
  await page.locator("#signin-oauth").click();
  await page.waitForURL(/github\.com/);
  await page.goto("/web/app/");

  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#scenario-category")).toHaveValue("campaigns");
  expect(await editorText(page)).toBe(text);
  await expect.poll(() => new URL(page.url()).hash).toBe("#/drafts/campaigns/route_probe");
});

test.describe("signed in with a branch on GitHub", () => {
  const LOGIN = "octotester";
  const REPO_PATH = "/repos/qwrtln/Homm3BG-mission-book";
  test.use({
    githubRoutes: [
      [
        { method: "GET", path: "/user", body: { login: LOGIN } },
        {
          method: "GET",
          path: REPO_PATH,
          body: {
            name: "Homm3BG-mission-book",
            owner: { login: "qwrtln" },
            default_branch: "main",
            permissions: { push: true },
          },
        },
        { method: "GET", path: `${REPO_PATH}/branches`, body: [{ name: `scenario-editor/${LOGIN}/half-written` }] },
        {
          method: "GET",
          path: /\/compare\//,
          body: { files: [{ filename: "draft-scenarios/clash/half_written.typ", sha: "s", status: "added" }] },
        },
        {
          method: "GET",
          path: /\/contents\/draft-scenarios\/clash\/half_written\.typ/,
          body: { content: btoa("% from branch\n") },
        },
      ],
      FIXTURE_OPTION,
    ],
  });

  test("an address opened in a fresh page, with an OAuth query string, reopens the branch", async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => localStorage.setItem("github_token", "t"));
    // The query string makes this a fresh load. A reload on top would cut it short.
    await page.goto("/web/app/?iss=https%3A%2F%2Fgithub.com%2Flogin%2Foauth#/drafts/clash/half_written");

    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#github-signin")).toBeHidden();
    const value = await editorText(page);
    expect(value).toBe("% from branch\n");
    // The branch names the category now: it shows, read-only.
    await expect(page.locator("#scenario-category")).toHaveValue("clash");
    await expect(page.locator("#scenario-category")).toBeDisabled();
  });
});

test.describe("a differing local draft is offered before a remote branch replaces it", () => {
  const LOGIN = "octotester";
  const REPO_PATH = "/repos/qwrtln/Homm3BG-mission-book";
  const BRANCH_PATH = "draft-scenarios/clash/half_written.typ";
  const BRANCH_TEXT = "% from branch\n";
  const BRANCH_SHA = "2b7bd37cd0574a3067d8725a80f1184364bd434d"; // git blob SHA of BRANCH_TEXT
  const LOCAL_TEXT = "% local crash recovery\n";

  test.use({
    githubRoutes: [
      [
        { method: "GET", path: "/user", body: { login: LOGIN } },
        {
          method: "GET",
          path: REPO_PATH,
          body: {
            name: "Homm3BG-mission-book",
            owner: { login: "qwrtln" },
            default_branch: "main",
            permissions: { push: true },
          },
        },
        { method: "GET", path: `${REPO_PATH}/branches`, body: [{ name: `scenario-editor/${LOGIN}/half-written` }] },
        {
          method: "GET",
          path: /\/compare\//,
          body: { files: [{ filename: BRANCH_PATH, sha: BRANCH_SHA, status: "added" }] },
        },
        {
          method: "GET",
          path: /\/contents\/draft-scenarios\/clash\/half_written\.typ/,
          body: { content: btoa(BRANCH_TEXT) },
        },
      ],
      FIXTURE_OPTION,
    ],
  });

  async function seedAndOpen(page: Page): Promise<void> {
    await page.evaluate(
      ([path, text]) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text),
      [BRANCH_PATH, LOCAL_TEXT],
    );
    await page.evaluate(() => localStorage.setItem("github_token", "t"));
    // The query string makes this a fresh load. A reload on top would cut it short.
    await page.goto("/web/app/?iss=https%3A%2F%2Fgithub.com%2Flogin%2Foauth#/drafts/clash/half_written");
  }

  test("the dialog shows; this browser's version keeps the local text, with the Local draft and Unsaved notes", async ({
    app,
  }) => {
    const { page } = app;
    await seedAndOpen(page);

    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await expect(page.locator("#confirm-title")).toHaveText("This scenario changed on GitHub and in this browser");
    await page.locator("#confirm-alt").click();

    await expect(page.locator("#workspace")).toBeVisible();
    expect(await editorText(page)).toBe(LOCAL_TEXT);
    await expect(page.locator("#draft-note")).toBeVisible();
    await expect(page.locator("#unsaved-note")).toBeVisible();
  });

  test("Discard opens the branch text, and the stored draft ends up equal to it", async ({ app }) => {
    const { page } = app;
    await seedAndOpen(page);

    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await page.locator("#confirm-ok").click();

    await expect(page.locator("#workspace")).toBeVisible();
    expect(await editorText(page)).toBe(BRANCH_TEXT);
    await expect.poll(() => storedDraft(page, BRANCH_PATH)).toBe(BRANCH_TEXT);
  });

  test("a local draft equal to the branch text opens without asking", async ({ app }) => {
    const { page } = app;
    await page.evaluate(
      ([path, text]) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text),
      [BRANCH_PATH, BRANCH_TEXT],
    );
    await page.evaluate(() => localStorage.setItem("github_token", "t"));
    // The query string makes this a fresh load. A reload on top would cut it short.
    await page.goto("/web/app/?iss=https%3A%2F%2Fgithub.com%2Flogin%2Foauth#/drafts/clash/half_written");

    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#confirm-dialog")).toBeHidden();
    expect(await editorText(page)).toBe(BRANCH_TEXT);
  });
});

test.describe("a differing local draft is offered before an edit replaces it", () => {
  const LOGIN = "octotester";
  const REPO_PATH = "/repos/qwrtln/Homm3BG-mission-book";
  const MISSION_BOOK_PATH = "clash/arcane_artillery.typ";
  const LOCAL_TEXT = "% local crash recovery for an existing scenario\n";

  test.use({
    githubRoutes: [
      [
        { method: "GET", path: "/user", body: { login: LOGIN } },
        {
          method: "GET",
          path: REPO_PATH,
          body: {
            name: "Homm3BG-mission-book",
            owner: { login: "qwrtln" },
            default_branch: "main",
            permissions: { push: true },
          },
        },
        { method: "GET", path: `${REPO_PATH}/branches`, body: [] },
        { method: "GET", path: /\/git\/ref\/heads\/.*updates/, status: 404, body: { message: "Not Found" } },
      ],
      FIXTURE_OPTION,
    ],
  });

  test("an updates address reload with a differing local draft asks; this browser's version keeps the local text", async ({
    app,
  }) => {
    const { page } = app;
    await page.evaluate(
      ([path, text]) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text),
      [MISSION_BOOK_PATH, LOCAL_TEXT],
    );
    await page.evaluate(() => localStorage.setItem("github_token", "t"));
    await page.goto("/web/app/#/updates/clash/arcane_artillery");
    await page.reload();

    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await expect(page.locator("#confirm-title")).toHaveText("This scenario changed on GitHub and in this browser");
    await page.locator("#confirm-alt").click();

    await expect(page.locator("#workspace")).toBeVisible();
    expect(await editorText(page)).toBe(LOCAL_TEXT);
  });

  test("a Mission Book edit pick with a differing local draft asks before replacing it", async ({ app }) => {
    const { page } = app;
    await page.evaluate(
      ([path, text]) => localStorage.setItem(`wasm-scenario-builder:draft:${path}`, text),
      [MISSION_BOOK_PATH, LOCAL_TEXT],
    );
    await page.evaluate(() => localStorage.setItem("github_token", "t"));
    await page.reload();

    await expect(page.locator("#resume-drafts")).toBeVisible();
    await openCreate(page);
    await page.locator("#start-edit").click();
    await page.locator("#search").fill("Arcane Artillery");
    const results = page.locator("#search-results .combobox-item");
    await expect(results.first()).toBeVisible();
    await results.first().dispatchEvent("mousedown");
    await page.locator("#go").click();

    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await expect(page.locator("#confirm-title")).toHaveText("This scenario changed on GitHub and in this browser");
  });
});

test("Save is not offered on the welcome screen when signed in", async ({ app }) => {
  const { page } = app;
  await page.evaluate(() => localStorage.setItem("github_token", "t"));
  await page.reload();
  await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
  await expect(page.locator("#github-save")).toBeHidden();
});
