// Tier 2. The gate in front of "Open PR": a new scenario must be saved and
// built from its saved text. Then the reminder that follows a contributor's
// save. The engine is stubbed and GitHub is
// faked, as in github.test.ts and member-modes.test.ts; the sign-in is a
// token seeded into localStorage.

import type { Locator, Page } from "@playwright/test";

import { PULL_REQUEST_BODY, UPSTREAM_OWNER, UPSTREAM_REPO } from "../../shared/github-contrib.ts";
import { editorBox, editorText, setEditorText } from "../helpers/editor.ts";
import { muteSubmitReminder } from "../stubs/install-stubs.ts";
import { BUILT_STATUS, engineCalls, expect, type GithubRoute, openScenarioList, test } from "./fixtures.ts";
import { holdCompiles, stopOpeningBuild } from "./workspace.ts";

interface RecordedRequest {
  method: string;
  url: string;
  body: string | null;
}

const TOKEN_KEY = "github_token";
const TOKEN = "gh-tier2-token";
const LOGIN = "octotester";
const BRANCH = `scenario-editor/${LOGIN}/submit-probe`;
const UPSTREAM_PATH = `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;
const PR_URL = `https://github.com/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/pull/7`;

const UNSAVED = "Save your changes";
const FOREIGN = /English only/;
const UNBUILT = "Build the PDF from your saved text";
const BUILDING = "Wait for the build to finish";

/**
 * Who is signed in. A contributor saves to a fork they already have; a
 * member saves to the upstream repository.
 */
function identityRoutes({ push }: { push: boolean }): GithubRoute[] {
  return [
    { method: "GET", path: "/user", body: { login: LOGIN } },
    {
      method: "GET",
      path: UPSTREAM_PATH,
      body: { name: UPSTREAM_REPO, owner: { login: UPSTREAM_OWNER }, default_branch: "main", permissions: { push } },
    },
    {
      method: "GET",
      path: `/repos/${LOGIN}/${UPSTREAM_REPO}`,
      body: { name: UPSTREAM_REPO, owner: { login: LOGIN }, default_branch: "main" },
    },
    { method: "GET", path: /\/branches(\?|$)/, body: [] },
  ];
}

/** A save to any branch of either repository, and a pull request opened for it. */
const SAVE_AND_PR_ROUTES: GithubRoute[] = [
  { method: "GET", path: /\/contents\//, status: 404, body: { message: "Not Found" } },
  { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
  { method: "GET", path: /\/git\/commits\//, body: { sha: "base-sha", tree: { sha: "base-tree-sha" } } },
  { method: "POST", path: /\/git\/blobs$/, body: { sha: "blob-sha" } },
  { method: "POST", path: /\/git\/trees$/, body: { sha: "new-tree-sha" } },
  { method: "POST", path: /\/git\/commits$/, body: { sha: "new-commit-sha", tree: { sha: "new-tree-sha" } } },
  { method: "POST", path: /\/git\/refs$/, body: { ref: "refs/heads/x" } },
  { method: "PATCH", path: /\/git\/refs\/heads\//, body: { ref: "refs/heads/x" } },
  { method: "GET", path: /\/pulls\?/, body: [] },
  { method: "POST", path: /\/pulls$/, status: 201, body: { html_url: PR_URL, number: 7 } },
];

/**
 * Playwright reads a bare array given to test.use() as a [value, options]
 * tuple, so a route list has to be wrapped. See github.test.ts.
 */
function routes(list: GithubRoute[]): [GithubRoute[], { scope: "test"; option: true }] {
  return [list, { scope: "test", option: true }];
}

/** Signs in. The reminder after a save stays away unless the test asks for it. */
async function signInAs(page: Page, { reminder = false } = {}): Promise<void> {
  if (!reminder) await muteSubmitReminder(page, BRANCH);
  await page.addInitScript(([key, token]) => localStorage.setItem(key, token), [TOKEN_KEY, TOKEN]);
  await page.reload();
  await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
}

/**
 * Records every api.github.com request the page makes from now on.
 *
 * @returns filled as they happen
 */
function recordGithubRequests(page: Page): RecordedRequest[] {
  const seen: RecordedRequest[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname !== "api.github.com") return;
    seen.push({ method: request.method(), url: request.url(), body: request.postData() });
  });
  return seen;
}

/**
 * The pull requests the page asked GitHub to create.
 */
function createdPulls(seen: RecordedRequest[]): { title: string; body: string }[] {
  return seen.filter((r) => r.method === "POST" && r.url.endsWith("/pulls")).map((r) => JSON.parse(r.body ?? "{}"));
}

/** Picks the blank Clash template, names it and presses "Open editor". */
async function pickBlankClash(page: Page): Promise<void> {
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill("Submit Probe");
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
}

/** Opens a blank Clash scenario and waits for the build opening starts. */
async function openBlankClash(page: Page): Promise<void> {
  await pickBlankClash(page);
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
}

/** Opens a blank Clash scenario whose opening build is stopped, so no PDF exists. */
async function openUnbuiltClash(page: Page): Promise<void> {
  const release = await holdCompiles(page);
  await pickBlankClash(page);
  await stopOpeningBuild(page, release);
}

async function save(page: Page): Promise<void> {
  await page.locator("#github-save").click();
  await expect(page.locator("#status-text")).toContainText("Saved to ");
  // One of the two, never both: a pull request to open, or the open one.
  await expect(page.locator("#github-open-pr, #github-pr-link")).toBeVisible();
}

async function build(page: Page): Promise<void> {
  await page.locator("#build").click();
  await expect(page.locator("#status-text")).toHaveText(/^Built /);
}

async function edit(page: Page): Promise<void> {
  await editorBox(page).click();
  await page.keyboard.type("x");
  await expect(page.locator("#unsaved-note")).toBeVisible();
}

/**
 * Clicks Open PR and waits for the dialog.
 *
 * @returns the dialog
 */
async function openDialog(page: Page): Promise<Locator> {
  await page.locator("#github-open-pr").click();
  const dialog = page.locator("#submit-dialog");
  await expect(dialog).toBeVisible();
  await expect(page.locator("#submit-title")).toHaveText("Before you open a pull request");
  return dialog;
}

/**
 * @param expected the unmet conditions, in order
 */
async function expectBlockers(page: Page, expected: string[]): Promise<void> {
  const list = page.locator("#submit-blockers");
  if (expected.length === 0) await expect(list).toBeHidden();
  else await expect(list).toBeVisible();
  await expect(list.locator("li")).toHaveText(expected);
}

test.describe("a contributor opening a new scenario's pull request", () => {
  test.use({ githubRoutes: routes([...identityRoutes({ push: false }), ...SAVE_AND_PR_ROUTES]) });

  test("saved but never built: the build condition is listed and nothing can be confirmed", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openUnbuiltClash(page);
    await save(page);

    await openDialog(page);
    await expectBlockers(page, [UNBUILT]);
    await expect(page.locator("#submit-confirm")).toBeDisabled();
  });

  test("built then edited: save, then build, then the pull request opens without a dialog", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openBlankClash(page);
    await save(page);
    await edit(page);

    await openDialog(page);
    await expectBlockers(page, [UNSAVED]);
    await page.locator("#submit-cancel").click();

    await save(page);
    await openDialog(page);
    await expectBlockers(page, [UNBUILT]);
    await page.locator("#submit-cancel").click();

    await build(page);
    const seen = recordGithubRequests(page);
    await page.locator("#github-open-pr").click();
    await expect(page.locator("#github-pr-link")).toBeVisible();
    await expect(page.locator("#submit-dialog")).toBeHidden();
    const pulls = createdPulls(seen);
    expect(pulls).toHaveLength(1);
    expect(pulls[0].body).toBe(PULL_REQUEST_BODY);
  });

  test("an upload changed and saved after the build: the build condition is listed", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openBlankClash(page);
    await save(page);

    await page.locator("#upload-open").click();

    await page.locator("#upload-panel-tab-header").click();
    await page.locator("#upload-header").setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from("not really an image, and never decoded"),
    });
    await expect(page.locator("#upload-header-card")).toBeVisible();
    await page.locator("#upload-done").click();
    await save(page);

    await openDialog(page);
    await expectBlockers(page, [UNBUILT]);
  });

  test("a build running when the dialog opens is re-checked when it ends", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openUnbuiltClash(page);
    await save(page);
    await page.evaluate(() => {
      globalThis.__stubCompileHold = new Promise<void>((resolve) => {
        globalThis.__releaseCompileHold = resolve;
      });
    });
    await page.locator("#build").click();
    await expect
      .poll(async () => (await engineCalls(page)).some((call) => call.method === "Worker.compile"))
      .toBe(true);

    await openDialog(page);
    await expectBlockers(page, [UNBUILT, BUILDING]);
    await expect(page.locator("#submit-confirm")).toBeDisabled();

    await page.evaluate(() => {
      globalThis.__stubCompileHold = null;
      globalThis.__releaseCompileHold?.();
    });
    await expectBlockers(page, []);
    await expect(page.locator("#submit-title")).toHaveText("Ready to open a pull request");
    const seen = recordGithubRequests(page);
    await page.locator("#submit-confirm").click();
    await expect(page.locator("#github-pr-link")).toBeVisible();
    expect(createdPulls(seen)).toHaveLength(1);
  });

  test("a scenario in another language saves, but gets no pull request until it is in English", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openBlankClash(page);
    const english = await editorText(page);
    await setEditorText(page, english.replace("#scenario(", '#set text(lang: "pl")\n\n#scenario('));
    await save(page);
    await build(page);
    const seen = recordGithubRequests(page);

    await openDialog(page);
    await expect(page.locator("#submit-blockers li")).toHaveText([FOREIGN]);
    await expect(page.locator("#submit-confirm")).toBeDisabled();
    await page.locator("#submit-cancel").click();
    expect(createdPulls(seen)).toEqual([]);

    await setEditorText(page, english);
    await openDialog(page);
    await expectBlockers(page, [UNSAVED]);
  });

  test("a save running when the dialog opens is re-checked when it ends", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openBlankClash(page);
    await save(page);
    await edit(page);
    // Registered after the GitHub stub, so it runs first: hold the second
    // save's ref update, then hand the request on to the stub.
    let release: () => void = () => {};
    const held = new Promise((resolve) => {
      release = () => resolve(undefined);
    });
    await page.route(/\/git\/refs\/heads\//, async (route) => {
      if (route.request().method() === "PATCH") await held;
      await route.fallback();
    });
    await page.locator("#github-save").click();
    await expect(page.locator("#status-text")).toContainText("Saving");

    await openDialog(page);
    await expectBlockers(page, [UNSAVED]);
    release();
    await expectBlockers(page, [UNBUILT]);
  });

  test("Escape cancels and hands focus back to Open PR", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openUnbuiltClash(page);
    await save(page);
    const seen = recordGithubRequests(page);

    await openDialog(page);
    await expect(page.locator("#submit-cancel")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#submit-dialog")).toBeHidden();
    await expect(page.locator("#github-open-pr")).toBeFocused();
    expect(createdPulls(seen)).toEqual([]);
  });
});

test.describe("the reminder after a contributor's save", () => {
  test.use({ githubRoutes: routes([...identityRoutes({ push: false }), ...SAVE_AND_PR_ROUTES]) });

  const reminder = (page: Page): Locator => page.getByRole("dialog", { name: "Saved. Send it in?" });

  test("shows once a day for a scenario, and Not yet leaves its word in the status bar", async ({ app }) => {
    const { page } = app;
    await signInAs(page, { reminder: true });
    await openBlankClash(page);
    await page.locator("#github-save").click();
    await expect(reminder(page)).toBeVisible();
    await page.locator("#reminder-later").click();
    await expect(reminder(page)).toBeHidden();
    await expect(page.locator("#status-text")).toHaveText("Saved. Not sent yet.");
    await expect(page.locator("#github-open-pr")).toBeVisible();

    await edit(page);
    await save(page);
    await expect(reminder(page)).toBeHidden();

    // A day later it is due again.
    await page.evaluate((branch) => {
      const shown = Date.now() - 24 * 60 * 60 * 1000;
      localStorage.setItem("wasm-scenario-builder:submit-reminder", JSON.stringify({ [branch]: shown }));
    }, BRANCH);
    await edit(page);
    await page.locator("#github-save").click();
    await expect(reminder(page)).toBeVisible();
  });

  test("Open pull request in it opens the pull request, and later saves stay quiet", async ({ app }) => {
    const { page } = app;
    await signInAs(page, { reminder: true });
    await openBlankClash(page);
    const seen = recordGithubRequests(page);
    await page.locator("#github-save").click();
    await page.locator("#reminder-open-pr").click();
    await expect(page.locator("#github-pr-link")).toBeVisible();
    expect(createdPulls(seen)).toHaveLength(1);

    const sent = page.getByRole("dialog", { name: "Your scenario is on its way!" });
    await expect(sent).toBeVisible();
    await expect(sent.locator(".sent-page")).toBeVisible();
    await expect(sent.getByRole("link", { name: "on GitHub" })).toHaveAttribute("href", PR_URL);
    await page.locator("#sent-close").click();
    await expect(sent).toBeHidden();

    await page.evaluate(() => localStorage.removeItem("wasm-scenario-builder:submit-reminder"));
    await edit(page);
    await save(page);
    await expect(reminder(page)).toBeHidden();
  });

  test("stays away, and leaves Open PR hidden, when another scenario was opened during the save", async ({ app }) => {
    const { page } = app;
    await signInAs(page, { reminder: true });
    await openBlankClash(page);
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let ended: () => void = () => {};
    const saved = new Promise<void>((resolve) => {
      ended = resolve;
    });
    // Registered after the GitHub stub, so it runs first: holds the last request of the save.
    await page.route(/\/git\/refs\/heads\//, async (route) => {
      if (route.request().method() !== "PATCH") return route.fallback();
      await held;
      await route.fallback();
      ended();
    });
    await page.locator("#github-save").click();
    await expect(page.locator("#status-text")).toContainText("Saving");

    await page.locator("#back-to-welcome").click();
    await page.locator("#scratch-clash").click();
    await page.locator("#scenario-name").fill("Another Probe");
    await page.locator("#go").click();
    await expect(page.locator("#scenario-title")).toHaveText("Another Probe");
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    release();
    await saved;
    await expect(page.locator("#github-save")).toBeEnabled();

    await expect(reminder(page)).toBeHidden();
    await expect(page.locator("#github-open-pr")).toBeHidden();
    expect(await page.evaluate(() => window.__lastSaveTarget?.())).toBeNull();
  });

  test("stays away when GitHub already has a pull request for the branch", async ({ app }) => {
    const { page } = app;
    await signInAs(page, { reminder: true });
    await page.route(/\/pulls\?/, (route) => route.fulfill({ status: 200, json: [{ html_url: PR_URL, number: 7 }] }));
    await openBlankClash(page);
    await page.locator("#github-save").click();
    await expect(page.locator("#github-pr-link")).toBeVisible();
    await expect(reminder(page)).toBeHidden();
  });

  test("stays away from a scenario in another language", async ({ app }) => {
    const { page } = app;
    await signInAs(page, { reminder: true });
    await openBlankClash(page);
    const english = await editorText(page);
    await setEditorText(page, english.replace("#scenario(", '#set text(lang: "pl")\n\n#scenario('));
    await save(page);
    await expect(reminder(page)).toBeHidden();
  });
});

test.describe("a member opening a new scenario's pull request", () => {
  test.use({ githubRoutes: routes([...identityRoutes({ push: true }), ...SAVE_AND_PR_ROUTES]) });

  test("saved and built: no reminder and no dialog, and the pull request opens", async ({ app }) => {
    const { page } = app;
    await signInAs(page, { reminder: true });
    await openBlankClash(page);
    await save(page);
    await expect(page.locator("#submit-reminder")).toBeHidden();
    const seen = recordGithubRequests(page);

    await page.locator("#github-open-pr").click();

    await expect(page.locator("#github-pr-link")).toBeVisible();
    await expect(page.locator("#submit-dialog")).toBeHidden();
    await expect(page.locator("#scenario-sent")).toBeHidden();
    expect(createdPulls(seen)).toHaveLength(1);

    // A later save goes to the same pull request, so there is none to open.
    await edit(page);
    await save(page);
    await expect(page.locator("#github-pr-link")).toBeVisible();
    await expect(page.locator("#github-open-pr")).toBeHidden();
  });
});

test.describe("a member editing a scenario in place", () => {
  test.use({
    githubRoutes: routes([
      ...identityRoutes({ push: true }),
      // No earlier edit branch: the save creates one.
      { method: "GET", path: /\/git\/ref\/heads\/.*updates/, status: 404, body: { message: "Not Found" } },
      ...SAVE_AND_PR_ROUTES,
    ]),
  });

  test("dirty and unbuilt: no dialog, and the pull request opens", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await page.locator("#start-edit").click();
    const results = await openScenarioList(page);
    await results.first().dispatchEvent("mousedown");
    await page.locator("#go").click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    await save(page);
    await edit(page);
    const seen = recordGithubRequests(page);

    await page.locator("#github-open-pr").click();

    await expect(page.locator("#github-pr-link")).toBeVisible();
    await expect(page.locator("#submit-dialog")).toBeHidden();
    expect(createdPulls(seen)).toHaveLength(1);
  });

  test("changed to another language: the dialog stops the pull request", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await page.locator("#start-edit").click();
    const results = await openScenarioList(page);
    await results.first().dispatchEvent("mousedown");
    await page.locator("#go").click();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    const english = await editorText(page);
    await setEditorText(page, `#set text(lang: "pl")\n${english}`);
    await save(page);

    await openDialog(page);
    await expect(page.locator("#submit-blockers li")).toHaveText([FOREIGN]);
    await expect(page.locator("#submit-confirm")).toBeDisabled();
    await page.locator("#submit-cancel").click();

    // The branch still holds the Polish text until the English one is saved.
    await setEditorText(page, english);
    await openDialog(page);
    await expect(page.locator("#submit-confirm")).toBeDisabled();
  });
});
