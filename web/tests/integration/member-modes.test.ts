// Tier 2. The welcome screen's modes: who is offered "Edit existing", and what
// that mode does. Only a signed-in repo member (upstream permissions.push) is
// offered the choice; everyone else keeps the picker they had. As in
// github.test.ts, the sign-in itself is a token seeded into localStorage, and
// api.github.com is stubbed.

import type { Page } from "@playwright/test";

import { UPSTREAM_OWNER, UPSTREAM_REPO } from "../../shared/github-contrib.ts";
import { categoryOfPath } from "../../shared/scenario-name.ts";
import { editorBox } from "../helpers/editor.ts";
import { BUILT_STATUS, expect, type GithubRoute, openCreate, openScenarioList, test } from "./fixtures.ts";

interface RecordedRequest {
  method: string;
  url: string;
  body: string | null;
}

const TOKEN_KEY = "github_token";
const TOKEN = "gh-tier2-token";
const LOGIN = "octotester";
const REPO_PATH = `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;

function identityRoutes({ push }: { push: boolean }): GithubRoute[] {
  return [
    { method: "GET", path: "/user", body: { login: LOGIN } },
    {
      method: "GET",
      path: REPO_PATH,
      body: {
        name: UPSTREAM_REPO,
        owner: { login: UPSTREAM_OWNER },
        default_branch: "main",
        permissions: { push },
      },
    },
    { method: "GET", path: `${REPO_PATH}/branches`, body: [] },
    // A non-member's fork lookup: they have none, and are not asked to make one here.
    { method: "GET", path: `/repos/${LOGIN}/${UPSTREAM_REPO}`, status: 404, body: { message: "Not Found" } },
  ];
}

/**
 * Playwright reads a bare array given to test.use() as a [value, options]
 * tuple, so a route list has to be wrapped. See github.test.ts.
 */
function routes(list: GithubRoute[]): [GithubRoute[], { scope: "test"; option: true }] {
  return [list, { scope: "test", option: true }];
}

async function signInAs(page: Page): Promise<void> {
  await page.addInitScript(([key, token]) => localStorage.setItem(key, token), [TOKEN_KEY, TOKEN]);
  await page.reload();
}

/**
 * Records every api.github.com request the page makes from now on.
 *
 * @returns filled as they happen
 */
function recordGithubRequests(page: Page): RecordedRequest[] {
  const seen: RecordedRequest[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname === "api.github.com") {
      seen.push({ method: request.method(), url: request.url(), body: request.postData() });
    }
  });
  return seen;
}

test("signed out, there is no edit card and the picker is there", async ({ app }) => {
  const { page } = app;
  await expect(page.locator("#welcome-picker")).toBeVisible();
  await expect(page.locator("#start-edit")).toBeHidden();
});

test.describe("signed in, but not a member", () => {
  test.use({ githubRoutes: routes(identityRoutes({ push: false })) });

  test("gets two start cards and no edit card, and the picker is there once membership is known", async ({ app }) => {
    const { page } = app;
    await signInAs(page);

    await expect(page.locator("#welcome-picker")).toBeVisible();
    await expect(page.locator("#start-edit")).toBeHidden();
    await expect(page.locator("#start-choice button:visible")).toHaveCount(2);
  });
});

test.describe("signed in as a member", () => {
  test.use({ githubRoutes: routes(identityRoutes({ push: true })) });

  test("the start cards switch between copying, editing in place and the wizard", async ({ app }) => {
    const { page, errors } = app;
    await signInAs(page);
    await test.step("gets three start cards, and still has the picker as it always was", async () => {
      await expect(page.locator("#start-edit")).toBeVisible();
      await expect(page.locator("#start-choice button:visible")).toHaveCount(3);
      await expect(page.locator("#start-edit")).toContainText("Edit an existing scenario");
      await expect(page.locator("#start-edit")).toContainText("Members only");
      await expect(page.locator("#start-copy")).toContainText("Copy an existing scenario");
      await expect(page.locator("#start-copy")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#welcome-picker")).toBeVisible();
      await expect(page.locator("#scratch-row")).not.toHaveAttribute("inert", "");
      // The name step waits for a pick, as it does for everyone.
      await expect(page.locator("#name-slide")).toHaveAttribute("inert", "");
      await expect(page.locator("#go")).toBeDisabled();
    });

    await test.step("the start cards come before the search box in Tab order", async () => {
      await page.locator("#start-copy").focus();
      await page.keyboard.press("Tab");
      await expect(page.locator("#start-wizard")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.locator("#start-edit")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.locator("#language-choice input[value='en']")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.locator("#search")).toBeFocused();
    });

    await test.step("Copy an existing scenario gives the name pane and the templates back", async () => {
      await page.keyboard.press("Escape"); // closes the list the focused search box opened
      await page.locator("#start-edit").click();

      await page.locator("#start-copy").click();

      await expect(page.locator("#pick-heading")).toHaveText("Start from an existing scenario");
      await expect(page.locator("#scratch-row")).not.toHaveAttribute("inert", "");
      await expect(page.locator("#start-choice")).toBeVisible();
      await expect(page.locator("#go")).toBeDisabled();
      await page.locator("#scratch-clash").click();
      await expect(page.locator("#name-slide")).not.toHaveAttribute("inert", "");
    });

    await test.step("a blank template picked before switching to Edit existing is dropped", async () => {
      await page.locator("#scratch-clash").click();
      await page.locator("#scenario-name").fill("Some Name");
      await expect(page.locator("#go")).toBeEnabled();

      await page.locator("#start-edit").click();

      await expect(page.locator("#go")).toBeDisabled();
      await expect(page.locator("#scratch-clash")).toHaveAttribute("aria-pressed", "false");
    });

    await test.step("Edit existing greys out the name pane and the blank-template row, and Open editor needs only a pick", async () => {
      await page.locator("#start-edit").click();

      for (const id of ["#name-slide", "#scratch-row"]) {
        await expect(page.locator(id)).toBeVisible();
        await expect(page.locator(id)).toHaveAttribute("inert", "");
        await expect(page.locator(id)).toHaveClass(/dimmed/);
      }
      await expect(page.locator("#go")).toBeDisabled();
      await expect(page.locator("#start-edit")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#start-copy")).toHaveAttribute("aria-pressed", "false");
      // The step-1 copy says the pick is edited in place, not copied.
      await expect(page.locator("#pick-heading")).toHaveText("Pick the scenario to edit");

      // A search that finds nothing offers no blank template: an edit opens an
      // existing scenario only.
      await page.locator("#search").fill("qqzzxxjj");
      await expect(page.locator("#search-results .combobox-empty")).toBeVisible();
      await expect(page.locator("#search-results [data-blank]")).toHaveCount(0);
      await page.locator("#search").fill("");

      const results = await openScenarioList(page);
      await results.first().dispatchEvent("mousedown");
      await expect(page.locator("#go")).toBeEnabled();
      // A pick does not bring the name step back: an edit keeps the scenario's own name.
      await expect(page.locator("#name-slide")).toHaveAttribute("inert", "");
    });

    await test.step("choosing the wizard from edit mode returns to new mode", async () => {
      await page.locator("#start-edit").click();
      await expect(page.locator("#start-edit")).toHaveAttribute("aria-pressed", "true");

      await page.locator("#start-wizard").click();

      await expect(page.locator("#start-wizard")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#start-edit")).toHaveAttribute("aria-pressed", "false");
      expect(await page.evaluate(() => window.__state?.pickerMode)).toBe("new");
    });

    expect(errors, "the page reported errors").toEqual([]);
  });
});

test.describe("a member with work to resume", () => {
  test.use({
    githubRoutes: routes([
      ...identityRoutes({ push: true }).filter((route) => !(route.path as string).endsWith("/branches")),
      { method: "GET", path: `${REPO_PATH}/branches`, body: [{ name: `scenario-editor/${LOGIN}/half-written` }] },
      {
        method: "GET",
        path: /\/compare\//,
        body: { files: [{ filename: "draft-scenarios/clash/half_written.typ", sha: "s", status: "added" }] },
      },
    ]),
  });

  test('sees the resume list, headed "Resume your work", full width, above the picker', async ({ app }) => {
    const { page } = app;
    await signInAs(page);

    await expect(page.locator("#resume-drafts")).toBeVisible();
    await expect(page.locator("#resume-drafts h2")).toHaveText("Resume your work");
    await openCreate(page);
    const resume = await page.locator("#resume-drafts").boundingBox();
    const top = await page.locator(".welcome-top").boundingBox();
    expect(resume && top && Math.abs(resume.width - top.width) < 2, "resume list is not full width").toBe(true);
    const banner = await page.locator("#start-choice").boundingBox();
    const pick = await page.locator(".pick-step").boundingBox();
    expect(
      banner && pick && banner.y + banner.height <= pick.y && Math.abs(banner.x - pick.x) < 2,
      "the start choice is not above the search, on the same left edge",
    ).toBe(true);
  });
});

test.describe("editing in place", () => {
  const NEW_TREE = "new-tree-sha";
  const BASE_ROUTES: GithubRoute[] = [
    { method: "GET", path: /\/git\/commits\//, body: { sha: "base-sha", tree: { sha: "base-tree-sha" } } },
    { method: "POST", path: /\/git\/blobs$/, body: { sha: "blob-sha" } },
    { method: "POST", path: /\/git\/trees$/, body: { sha: NEW_TREE } },
    { method: "POST", path: /\/git\/commits$/, body: { sha: "new-commit-sha", tree: { sha: NEW_TREE } } },
    { method: "POST", path: /\/git\/refs$/, body: { ref: "refs/heads/x" } },
    { method: "PATCH", path: /\/git\/refs\/heads\//, body: { ref: "refs/heads/x" } },
  ];

  /**
   * Opens Edit existing and picks the first scenario the book lists.
   *
   * @returns the picked scenario's repository path
   */
  async function pickFirstScenario(page: Page): Promise<string> {
    await signInAs(page);
    await page.locator("#start-edit").click();
    const results = await openScenarioList(page);
    const path = (await results.first().getAttribute("data-path")) as string;
    await results.first().dispatchEvent("mousedown");
    return path;
  }

  test.describe("with no earlier edit branch", () => {
    test.use({
      githubRoutes: routes([
        ...identityRoutes({ push: true }),
        { method: "GET", path: /\/git\/ref\/heads\/.*updates/, status: 404, body: { message: "Not Found" } },
        { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
        ...BASE_ROUTES,
      ]),
    });

    test("opens the file's own source, saves it at its own path on an updates/ branch, and offers the PR", async ({
      app,
    }) => {
      const { page } = app;
      const path = await pickFirstScenario(page);
      await page.locator("#go").click();

      await expect(page.locator("#workspace")).toBeVisible();
      await expect(page.locator("#edit-branch-prompt")).toBeHidden();
      await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);

      const seen = recordGithubRequests(page);
      await page.locator("#github-save").click();
      await expect(page.locator("#github-open-pr")).toBeVisible();

      const trees = seen.filter((r) => r.method === "POST" && r.url.endsWith("/git/trees"));
      expect(JSON.parse(trees[0].body ?? "{}").tree.map((entry: { path: string }) => entry.path)).toEqual([path]);
      const patch = seen.find((r) => r.method === "PATCH");
      expect(decodeURIComponent(patch?.url ?? "")).toContain(`/scenario-editor/${LOGIN}/updates/`);
      expect(JSON.parse(patch?.body ?? "{}").force, "a plain edit must not force-move the branch").toBeUndefined();
    });

    test("edit mode shows the category read-only", async ({ app }) => {
      const { page } = app;
      const path = await pickFirstScenario(page);
      await page.locator("#go").click();
      await expect(page.locator("#workspace")).toBeVisible();
      await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);

      const category = page.locator("#scenario-category");
      await expect(category).toBeDisabled();
      // The picked scenario's own category, whichever the book lists first.
      await expect(category).toHaveValue(categoryOfPath(path) ?? "");
      await expect(category).toHaveAttribute("title", "The category is fixed once the scenario is saved to GitHub.");
    });
  });

  test.describe("after GitHub has revoked the sign-in", () => {
    test.use({
      githubRoutes: routes([
        ...identityRoutes({ push: true }),
        { method: "GET", path: /\/git\/ref\/heads\//, status: 401, body: { message: "Bad credentials" } },
      ]),
    });

    // The token was good when the page loaded and died before Open editor.
    // The member is told to sign in again, not shown a bare status code.
    test("Open editor drops the token and offers sign-in again", async ({ app }) => {
      const { page } = app;
      await pickFirstScenario(page);
      await page.locator("#go").click();

      await expect(page.locator("#go-hint")).toHaveText("Your GitHub sign-in has expired. Sign in again.");
      await expect(page.locator("#github-signin")).toBeVisible();
      await expect(page.locator("#github-status")).toBeHidden();
      await expect(page.locator("#workspace")).toBeHidden();
      // addInitScript seeds the token on every load, so check before any reload.
      expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull();
    });
  });

  test.describe("with an earlier edit branch", () => {
    const BRANCH_COPY = "% the copy on the earlier edit branch\n";

    test.use({
      githubRoutes: routes([
        ...identityRoutes({ push: true }),
        { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
        { method: "GET", path: /\/contents\/.*ref=.*updates/, body: { content: btoa(BRANCH_COPY) } },
        ...BASE_ROUTES,
      ]),
    });

    test("asks, and Continue opens the branch's copy", async ({ app }) => {
      const { page } = app;
      await pickFirstScenario(page);
      await page.locator("#go").click();

      await expect(page.locator("#edit-branch-prompt")).toBeVisible();
      await expect(page.locator("#workspace")).toBeHidden();

      await page.locator("#edit-continue").click();

      await expect(page.locator("#workspace")).toBeVisible();
      await expect(editorBox(page)).toContainText("the copy on the earlier edit branch");
    });

    test.describe("made before the book moved to Typst", () => {
      test.use({
        githubRoutes: routes([
          ...identityRoutes({ push: true }),
          { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
          { method: "GET", path: /\/contents\/.*\.typ\?ref=.*updates/, status: 404, body: { message: "Not Found" } },
          { method: "GET", path: /\/contents\/.*\.tex\?ref=.*updates/, body: { content: btoa(BRANCH_COPY) } },
          ...BASE_ROUTES,
        ]),
      });

      test("Continue opens the branch's .tex", async ({ app }) => {
        const { page } = app;
        await pickFirstScenario(page);
        await page.locator("#go").click();
        await page.locator("#edit-continue").click();

        await expect(editorBox(page)).toContainText("the copy on the earlier edit branch");
        await expect(page.locator("#build")).toBeDisabled();
      });
    });

    test("asks, and Start over opens main's copy and force-resets the branch only on the first save", async ({
      app,
    }) => {
      const { page } = app;
      await pickFirstScenario(page);
      await page.locator("#go").click();
      await expect(page.locator("#edit-branch-prompt")).toBeVisible();

      const seen = recordGithubRequests(page);
      await page.locator("#edit-start-over").click();

      await expect(page.locator("#workspace")).toBeVisible();
      await expect(editorBox(page)).not.toContainText("the copy on the earlier edit branch");
      expect(
        seen.filter((r) => r.method !== "GET"),
        "starting over changed the branch before any save",
      ).toEqual([]);

      await page.locator("#github-save").click();
      await expect(page.locator("#github-open-pr")).toBeVisible();
      expect(JSON.parse(seen.find((r) => r.method === "PATCH")?.body ?? "{}").force).toBe(true);

      // A second save builds on the first: only the first one resets. A
      // save with nothing changed since is a no-op, so make an edit first.
      await editorBox(page).click();
      await page.keyboard.type("x");
      seen.length = 0;
      await page.locator("#github-save").click();
      await expect.poll(() => seen.some((r) => r.method === "PATCH")).toBe(true);
      expect(JSON.parse(seen.find((r) => r.method === "PATCH")?.body ?? "{}").force).toBeUndefined();
    });
  });
});
