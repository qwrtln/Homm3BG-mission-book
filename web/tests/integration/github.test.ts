// Tier 2. The GitHub-facing surface of the app: the signed-out header, the
// signed-in header, the resume-drafts list, and a save. The OAuth round trip
// itself is never performed — github-auth.ts redirects to github.com and
// trades the code through a Cloudflare relay, neither of which a browser test
// may reach. What is reachable is everything downstream of the token, because
// the token is only ever read back out of localStorage under "github_token".
// Seeding that key through page.addInitScript is therefore the whole of the
// sign-in this file needs. See web/tests/README.md for the stubbing contract.

import type { Page } from "@playwright/test";
import { slugify, UPSTREAM_OWNER, UPSTREAM_REPO } from "../../shared/github-contrib.ts";
import { editorBox, editorText } from "../helpers/editor.ts";
import { blobSha } from "../helpers/local-store.ts";
import { BUILT_STATUS, chooseFromMenu, expect, type GithubRoute, openScenarioList, test } from "./fixtures.ts";

// The localStorage key github-auth.ts persists the token in. It is a private
// constant there, so it is repeated here rather than imported; if it changes,
// every signed-in test below falls back to the signed-out surface and fails.
const TOKEN_KEY = "github_token";
const TOKEN = "gh-tier2-token";
const LOGIN = "octotester";
const DEFAULT_BRANCH = "main";

/** The three calls discoverGithubContext makes for a push-capable user. */
const MEMBER_ROUTES = [
  { method: "GET", path: "/user", body: { login: LOGIN } },
  {
    method: "GET",
    path: `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`,
    body: {
      name: UPSTREAM_REPO,
      owner: { login: UPSTREAM_OWNER },
      default_branch: DEFAULT_BRANCH,
      permissions: { push: true },
    },
  },
  { method: "GET", path: `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/branches`, body: [] },
];

/**
 * Playwright reads a bare array given to test.use() as a [value, options]
 * tuple and keeps only its first element, so a route list must be wrapped or
 * the stub receives one route object instead of the list. (Reported: the
 * `githubRoutes` option in fixtures.ts invites the bare form.)
 *
 * @param list
 */
function routes(list: GithubRoute[]): [GithubRoute[], { scope: "test" }] {
  // Playwright's typings model the options as { scope }; `option` is what it reads at runtime.
  return [list, { option: true } as unknown as { scope: "test" }];
}

/**
 * Signs in the way the app itself does: a token in localStorage, read on the
 * next load. addInitScript lands before the app's modules run, and the reload
 * is what makes that true — the `app` fixture has already navigated by the
 * time a test body runs, so seeding without reloading would change nothing.
 *
 * @param page
 */
async function signInAs(page: Page): Promise<void> {
  await page.addInitScript(([key, token]: [string, string]) => localStorage.setItem(key, token), [TOKEN_KEY, TOKEN] as [
    string,
    string,
  ]);
  await page.reload();
}

interface RecordedRequest {
  method: string;
  url: string;
  body: string | null;
}

interface TreeEntry {
  path: string;
  sha: string | null;
}

/**
 * Records every api.github.com request the page makes from now on.
 *
 * @param page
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

test("signed out, the header offers sign-in and the app calls no GitHub API", async ({ app }) => {
  const { page, errors } = app;

  // The recorder has to be listening before the load it judges, and the
  // fixture's navigation is already done, so this reloads under the listener.
  // A reload is a cold load for this app: it initializes once, on load.
  const requests = recordGithubRequests(page);
  await page.reload();

  await expect(page.locator("#github-signin")).toBeVisible();
  await expect(page.locator("#github-status")).toBeHidden();
  await expect(page.locator("#resume-drafts")).toBeHidden();

  // A settle point with teeth: by the time the book's scenario list has been
  // fetched and drawn, anything the GitHub modules meant to do on load has
  // had its chance.
  await openScenarioList(page);

  expect(requests, "a signed-out cold load called the GitHub API").toEqual([]);
  expect(errors, "the page reported errors on a signed-out cold load").toEqual([]);
});

test.describe("signed in", () => {
  test.use({ githubRoutes: routes(MEMBER_ROUTES) });

  test("the header swaps to the signed-in strip, with save ready and no PR yet", async ({ app }) => {
    const { page, errors } = app;
    await signInAs(page);

    // Shown, though empty on the welcome screen: Save waits for an open scenario.
    await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
    await expect(page.locator("#github-signin")).toBeHidden();

    // Nothing is open on the welcome screen, so there is nothing to save yet.
    const save = page.locator("#github-save");
    await expect(save).toBeHidden();
    await page.locator('[data-category="clash"]').click();
    await page.locator("#scenario-name").fill("Save Probe");
    await page.locator("#go").click();
    await expect(save).toBeVisible();
    await expect(save).toBeEnabled();
    await expect(save).toHaveText("Save");
    // Nothing has been pushed, so there is nothing to open a PR against.
    await expect(page.locator("#github-open-pr")).toBeHidden();
    await expect(page.locator("#github-pr-link")).toBeHidden();
    // This user has no scenario-editor/<login>/* branches: no resume list.
    await expect(page.locator("#resume-drafts")).toBeHidden();

    expect(errors, "the page reported errors while signing in").toEqual([]);
  });

  test("signing out puts the signed-out header back", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");

    await chooseFromMenu(page, "github-signout");

    await expect(page.locator("#github-signin")).toBeVisible();
    await expect(page.locator("#github-status")).toBeHidden();
    // Signed out, the menu has nothing to sign out of.
    await page.locator("#header-menu-toggle").click();
    await expect(page.locator("#theme-toggle")).toBeVisible();
    await expect(page.locator("#github-signout")).toBeHidden();
  });
});

test.describe("the resume-drafts list", () => {
  const BRANCH = `scenario-editor/${LOGIN}/half-written`;
  const TEX_PATH = "draft-scenarios/clash/half_written.typ";

  test.use({
    githubRoutes: routes([
      ...MEMBER_ROUTES.filter((route) => !route.path.endsWith("/branches")),
      // One branch of this user's own, plus one that is not theirs: only the
      // prefixed one may be offered.
      {
        method: "GET",
        path: `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/branches`,
        body: [{ name: BRANCH }, { name: "scenario-editor/someone-else/theirs" }, { name: DEFAULT_BRANCH }],
      },
      {
        method: "GET",
        path: /\/compare\//,
        body: {
          files: [{ filename: TEX_PATH, sha: "tex-sha", status: "added" }],
          // Oldest first, as GitHub lists them: only the last one counts.
          commits: [
            { commit: { committer: { date: "2020-01-01T00:00:00Z" } } },
            { commit: { committer: { date: new Date(Date.now() - 3 * 3600 * 1000).toISOString() } } },
          ],
        },
      },
    ]),
  });

  test("offers this user's own unfinished branches, and only those", async ({ app }) => {
    const { page, errors } = app;
    await signInAs(page);

    await expect(page.locator("#resume-drafts")).toBeVisible();
    const entries = page.locator("#resume-list .combobox-item");
    await expect(entries).toHaveCount(1);
    await expect(entries.first()).toContainText("Half Written Clash");
    await expect(entries.first()).toHaveAttribute("title", `Branch ${BRANCH}`);
    await expect(entries.first()).toContainText("On GitHub");
    await expect(entries.first()).toContainText("last edit 3 hours ago");

    expect(errors, "the page reported errors while listing drafts").toEqual([]);
  });
});

test.describe("deleting a work in progress", () => {
  const BRANCH = `scenario-editor/${LOGIN}/half-written`;
  const TEX_PATH = "draft-scenarios/clash/half_written.typ";
  const REF = `https://api.github.com/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/git/refs/heads/${encodeURIComponent(BRANCH)}`;

  test.use({
    githubRoutes: routes([
      ...MEMBER_ROUTES.filter((route) => !route.path.endsWith("/branches")),
      { method: "GET", path: `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/branches`, body: [{ name: BRANCH }] },
      {
        method: "GET",
        path: /\/compare\//,
        body: { files: [{ filename: TEX_PATH, sha: "tex-sha", status: "added" }] },
      },
      { method: "DELETE", path: /\/git\/refs\/heads\//, status: 204, body: null },
    ]),
  });

  test("the bin button asks first: Cancel and Escape keep the branch, OK deletes it and removes the row", async ({
    app,
  }) => {
    const { page, errors } = app;
    await signInAs(page);
    await test.step("each row has a bin button", async () => {
      await expect(page.locator("#resume-list .resume-delete")).toHaveCount(1);
      await expect(page.locator("#resume-list .resume-delete")).toHaveAccessibleName(/Delete/);
    });

    await test.step("cancelling the confirmation deletes nothing", async () => {
      const requests = recordGithubRequests(page);

      await page.locator("#resume-list .resume-delete").click();
      const dialog = page.locator("#confirm-dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText("Half Written");
      await expect(dialog).toContainText("This cannot be undone.");
      await page.locator("#confirm-cancel").click();

      await expect(dialog).toBeHidden();
      expect(requests.filter((r) => r.method === "DELETE")).toHaveLength(0);
      await expect(page.locator("#resume-list .combobox-item")).toHaveCount(1);
    });

    await test.step("Escape also cancels", async () => {
      const requests = recordGithubRequests(page);

      await page.locator("#resume-list .resume-delete").click();
      await expect(page.locator("#confirm-dialog")).toBeVisible();
      await page.keyboard.press("Escape");

      await expect(page.locator("#confirm-dialog")).toBeHidden();
      expect(requests.filter((r) => r.method === "DELETE")).toHaveLength(0);
    });

    await test.step("confirming deletes the branch and removes the row", async () => {
      const requests = recordGithubRequests(page);

      await page.locator("#resume-list .resume-delete").click();
      await page.locator("#confirm-ok").click();

      await expect(page.locator("#resume-drafts")).toBeHidden();
      expect(requests.filter((r) => r.method === "DELETE").map((r) => r.url)).toEqual([REF]);
    });

    expect(errors, "the page reported errors").toEqual([]);
  });
});

test.describe("saving a scenario", () => {
  const NAME = "Tier Two Probe";
  const BRANCH = `scenario-editor/${LOGIN}/${slugify(NAME)}`;

  const SAVE_ROUTES = [
    ...MEMBER_ROUTES,
    // The category's main.typ is absent on both the branch and the default
    // branch, so no \input line is added and the commit carries the .typ alone.
    { method: "GET", path: /\/contents\//, status: 404, body: { message: "Not Found" } },
    { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
    { method: "GET", path: /\/git\/commits\//, body: { sha: "base-sha", tree: { sha: "base-tree-sha" } } },
    { method: "POST", path: /\/git\/blobs$/, body: { sha: "blob-sha" } },
    { method: "POST", path: /\/git\/trees$/, body: { sha: "new-tree-sha" } },
    { method: "POST", path: /\/git\/commits$/, body: { sha: "new-commit-sha", tree: { sha: "new-tree-sha" } } },
    { method: "PATCH", path: /\/git\/refs\/heads\//, body: { ref: `refs/heads/${BRANCH}` } },
  ];

  test.use({ githubRoutes: routes(SAVE_ROUTES) });

  /**
   * Opens the editor on a blank Clash scenario named NAME, without touching
   * the book's own content — a template pick fetches templates/default.typ
   * and nothing else.
   *
   * @param page
   */
  async function openBlankClash(page: Page): Promise<void> {
    await page.locator("#scratch-clash").click();
    await page.locator("#scenario-name").fill(NAME);
    await page.locator("#go").click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  }

  test("pushes one commit to this user's own branch, and offers the PR after", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
    await openBlankClash(page);

    const requests = recordGithubRequests(page);

    // Clicked from inside the page so the handler's synchronous prologue —
    // which disables the button — has run by the time click() returns. A
    // Playwright click would race the network the save then waits on.
    const disabledOnClick = await page.evaluate(() => {
      const button = document.getElementById("github-save") as HTMLButtonElement;
      button.click();
      return button.disabled;
    });
    expect(disabledOnClick, "the save button stayed clickable while a save was in flight").toBe(true);

    const save = page.locator("#github-save");
    await expect(save).toHaveText("Save");
    await expect(save).toBeEnabled();
    await expect(page.locator("#github-open-pr")).toBeVisible();
    await expect(page.locator("#status-text")).toContainText(`${UPSTREAM_OWNER}/${UPSTREAM_REPO}@${BRANCH}`);

    // The UI says it saved; these say what it actually sent.
    const blobs = requests.filter((r) => r.method === "POST" && r.url.endsWith("/git/blobs"));
    expect(blobs, "the save pushed no blob").toHaveLength(1);
    const trees = requests.filter((r) => r.method === "POST" && r.url.endsWith("/git/trees"));
    expect(trees, "the save created no tree").toHaveLength(1);
    // The path is the app's own, derived from the typed name; assert its
    // shape, never a name out of the book.
    expect((JSON.parse(trees[0].body ?? "{}") as { tree: TreeEntry[] }).tree.map((entry) => entry.path)).toEqual([
      expect.stringMatching(/^draft-scenarios\/clash\/[a-z0-9_-]+\.typ$/),
    ]);
    const commits = requests.filter((r) => r.method === "POST" && r.url.endsWith("/git/commits"));
    expect(commits, "the save created no commit").toHaveLength(1);
    expect(JSON.parse(commits[0].body ?? "{}").parents).toEqual(["base-sha"]);
    const updates = requests.filter((r) => r.method === "PATCH");
    expect(
      updates.map((r) => r.url),
      "the branch tip was not moved exactly once",
    ).toEqual([
      `https://api.github.com/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/git/refs/heads/${encodeURIComponent(BRANCH)}`,
    ]);
    expect(JSON.parse(updates[0].body ?? "{}").sha).toBe("new-commit-sha");

    // Where the next save and "Open PR" will aim.
    expect(await page.evaluate(() => window.__lastSaveTarget?.())).toEqual({
      owner: UPSTREAM_OWNER,
      repo: UPSTREAM_REPO,
      branch: BRANCH,
      commitSha: "new-commit-sha",
      isMember: true,
    });
    // No page-errors assertion here: the routes deliberately 404 the group
    // file, and Chromium logs every 404 as a console error.
  });

  test("a save records the saved text as the local copy's baseline", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await openBlankClash(page);
    // An edit, so the saved text differs from the template the open recorded as the baseline.
    await page.locator(".cm-content").click();
    await page.keyboard.type("% edited before saving");

    await page.locator("#github-save").click();
    await expect(page.locator("#github-open-pr")).toBeVisible();

    const saved = await editorText(page);
    const expected = blobSha(saved);
    const baseSha = await page.evaluate(async () => {
      const path = window.__state?.chosenPath;
      if (!path || !globalThis.__localStore) throw new Error("no open scenario or no __localStore hook");
      return (await globalThis.__localStore.loadRecord(path)).baseSha;
    });
    expect(baseSha, "the local copy does not know which text GitHub now holds").toBe(expected);
  });

  test("a save commits under the chosen category and then locks it", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
    await openBlankClash(page);

    const category = page.locator("#scenario-category");
    await expect(category).toBeEnabled();
    await category.selectOption("coops");
    await expect.poll(() => new URL(page.url()).hash).toMatch(/^#\/drafts\/coops\//);
    // The heading's rewrite is an edit like any other: it is not saved yet.
    await expect(page.locator("#unsaved-note")).toBeVisible();

    const requests = recordGithubRequests(page);
    // Clicked from inside the page, as above: the save has taken its path by
    // the time click() returns, so the category must already be fixed.
    const lockedOnClick = await page.evaluate(() => {
      document.getElementById("github-save")?.click();
      return (document.getElementById("scenario-category") as HTMLSelectElement).disabled;
    });
    expect(lockedOnClick, "the category stayed changeable while a save was in flight").toBe(true);
    await expect(page.locator("#github-open-pr")).toBeVisible();

    const trees = requests.filter((r) => r.method === "POST" && r.url.endsWith("/git/trees"));
    expect((JSON.parse(trees[0].body ?? "{}") as { tree: TreeEntry[] }).tree.map((entry) => entry.path)).toEqual([
      expect.stringMatching(/^draft-scenarios\/coops\/[a-z0-9_-]+\.typ$/),
    ]);
    const blobs = requests.filter((r) => r.method === "POST" && r.url.endsWith("/git/blobs"));
    expect(JSON.parse(blobs[0].body ?? "{}").content).toContain("[Cooperative Scenario]");
    await expect(category).toHaveValue("coops");
    await expect(category).toBeDisabled();
    await expect(category).toHaveAttribute("title", "The category is fixed once the scenario is saved to GitHub.");
  });

  test.describe("when GitHub refuses", () => {
    test.use({
      githubRoutes: routes([
        ...MEMBER_ROUTES,
        { method: "GET", path: /\/contents\//, status: 404, body: { message: "Not Found" } },
        { method: "GET", path: /\/git\/ref\/heads\//, status: 500, body: { message: "Server Error" } },
      ]),
    });

    test("says so and hands the button back", async ({ app }) => {
      const { page } = app;
      await signInAs(page);
      await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
      await openBlankClash(page);

      await page.locator("#github-save").click();

      await expect(page.locator("#status-text")).toContainText("500");
      // The failure path must re-enable the button, or a save can never be
      // retried without a reload.
      await expect(page.locator("#github-save")).toBeEnabled();
      await expect(page.locator("#github-save")).toHaveText("Save");
      await expect(page.locator("#github-open-pr")).toBeHidden();
      // Nothing reached GitHub, so the category is still the contributor's to change.
      await expect(page.locator("#scenario-category")).toBeEnabled();
    });
  });
});

test.describe("a non-member whose fork has fallen behind", () => {
  const NAME = "Stale Fork Probe";
  const BRANCH = `scenario-editor/${LOGIN}/${slugify(NAME)}`;
  const UPSTREAM = `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;
  const FORK = `/repos/${LOGIN}/${UPSTREAM_REPO}`;
  const repo = (owner: string) => ({
    name: UPSTREAM_REPO,
    owner: { login: owner },
    default_branch: DEFAULT_BRANCH,
    permissions: { push: false },
  });
  const book = '#book[\n  #add("draft-scenarios/sections/coop_campaign_rules")\n]\n';
  const readme = "#### Draft Scenarios\n<table>\n<tbody>\n</tbody>\n</table>\n";

  test.use({
    githubRoutes: routes([
      { method: "GET", path: "/user", body: { login: LOGIN } },
      { method: "GET", path: UPSTREAM, body: repo(UPSTREAM_OWNER) },
      { method: "GET", path: FORK, body: repo(LOGIN) },
      { method: "GET", path: `${FORK}/branches`, body: [] },
      { method: "GET", path: `${UPSTREAM}/contents/draft-scenarios/drafts.typ`, body: { content: btoa(book) } },
      { method: "GET", path: `${UPSTREAM}/contents/README.md`, body: { content: btoa(readme) } },
      // The fork predates the draft book, and the new branch does not exist.
      { method: "GET", path: /\/contents\//, status: 404, body: { message: "Not Found" } },
      { method: "GET", path: `${UPSTREAM}/git/ref/heads/${DEFAULT_BRANCH}`, body: { object: { sha: "upstream-sha" } } },
      { method: "GET", path: /\/git\/ref\/heads\//, status: 404, body: { message: "Not Found" } },
      { method: "POST", path: `${FORK}/git/refs`, status: 422, body: { message: "Reference update failed" } },
      { method: "POST", path: `${FORK}/merge-upstream`, status: 409, body: { message: "Merge conflict" } },
      { method: "GET", path: /\/git\/commits\//, body: { sha: "upstream-sha", tree: { sha: "base-tree-sha" } } },
      { method: "POST", path: /\/git\/blobs$/, body: { sha: "blob-sha" } },
      { method: "POST", path: /\/git\/trees$/, body: { sha: "new-tree-sha" } },
      { method: "POST", path: /\/git\/commits$/, body: { sha: "new-commit-sha", tree: { sha: "new-tree-sha" } } },
      { method: "PATCH", path: /\/git\/refs\/heads\//, body: { ref: `refs/heads/${BRANCH}` } },
    ]),
  });

  async function openProbe(page: Page): Promise<void> {
    await signInAs(page);
    await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
    await page.locator("#scratch-clash").click();
    await page.locator("#scenario-name").fill(NAME);
    await page.locator("#go").click();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  }

  test("a save starts the branch at upstream's tip and ends on Saved to", async ({ app }) => {
    const { page } = app;
    // Registered after the stub, so it answers first: GitHub accepts the ref.
    await page.route(/\/git\/refs$/, (route) =>
      route.fulfill({ status: 201, contentType: "application/json", body: "{}" }),
    );
    await openProbe(page);
    const requests = recordGithubRequests(page);

    await page.locator("#github-save").click();

    await expect(page.locator("#status-text")).toHaveText(`Saved to ${LOGIN}/${UPSTREAM_REPO}@${BRANCH}.`);
    const ref = requests.find((r) => r.method === "POST" && r.url.endsWith("/git/refs"));
    expect(JSON.parse(ref?.body ?? "{}").sha).toBe("upstream-sha");
    const tree = requests.find((r) => r.method === "POST" && r.url.endsWith("/git/trees"));
    const paths = (JSON.parse(tree?.body ?? "{}") as { tree: TreeEntry[] }).tree.map((entry) => entry.path);
    expect(paths).toContain("draft-scenarios/drafts.typ");
    expect(paths).toContain("README.md");
  });

  test("when GitHub refuses every way, says to sync the fork and keeps the text", async ({ app }) => {
    const { page } = app;
    await openProbe(page);
    await editorBox(page).click();
    await page.keyboard.type("% keep me");
    const typed = await editorText(page);
    const requests = recordGithubRequests(page);

    await page.locator("#github-save").click();

    const status = page.locator("#status-text");
    await expect(status).toContainText(`https://github.com/${LOGIN}/${UPSTREAM_REPO}`);
    await expect(status).toContainText('press "Sync fork", then save again');
    await expect(status).toHaveClass(/bad/);
    expect(await editorText(page)).toBe(typed);
    await expect(page.locator("#github-save")).toBeEnabled();
    expect(requests.filter((r) => r.method === "PATCH" || r.url.endsWith("/git/blobs"))).toEqual([]);
  });
});

test.describe("saving a resumed draft", () => {
  // Deliberately not slugify("Half Written"): the title a resume derives from
  // the file name must not decide which branch the next save lands on.
  const BRANCH = `scenario-editor/${LOGIN}/original-name`;
  const TEX_PATH = "draft-scenarios/clash/half_written.typ";

  test.use({
    githubRoutes: routes([
      ...MEMBER_ROUTES.filter((route) => !route.path.endsWith("/branches")),
      { method: "GET", path: `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/branches`, body: [{ name: BRANCH }] },
      {
        method: "GET",
        path: /\/compare\//,
        body: { files: [{ filename: TEX_PATH, sha: "tex-sha", status: "added" }] },
      },
      // The draft's own file exists on the branch; the group file does not.
      {
        method: "GET",
        path: /\/contents\/draft-scenarios\/clash\/half_written\.typ/,
        body: { content: btoa("% draft\n") },
      },
      { method: "GET", path: /\/contents\//, status: 404, body: { message: "Not Found" } },
      { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
      { method: "GET", path: /\/git\/commits\//, body: { sha: "base-sha", tree: { sha: "base-tree-sha" } } },
      { method: "POST", path: /\/git\/blobs$/, body: { sha: "blob-sha" } },
      { method: "POST", path: /\/git\/trees$/, body: { sha: "new-tree-sha" } },
      { method: "POST", path: /\/git\/commits$/, body: { sha: "new-commit-sha", tree: { sha: "new-tree-sha" } } },
      { method: "PATCH", path: /\/git\/refs\/heads\//, body: { ref: `refs/heads/${BRANCH}` } },
    ]),
  });

  test("a resumed GitHub draft shows its category read-only", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await page.locator("#resume-list .combobox-item").first().click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);

    await expect(page.locator("#scenario-category")).toHaveValue("clash");
    await expect(page.locator("#scenario-category")).toBeDisabled();
  });

  test("goes back to the branch it was resumed from, not a new one", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await page.locator("#resume-list .combobox-item").first().click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);

    // A resumed draft with no edits has nothing to push; make one so this
    // save actually goes out.
    await editorBox(page).click();
    await page.keyboard.type("x");

    const requests = recordGithubRequests(page);
    await page.locator("#github-save").click();
    await expect(page.locator("#status-text")).toContainText(`@${BRANCH}`);

    const updates = requests.filter((r) => r.method === "PATCH");
    expect(
      updates.map((r) => r.url),
      "the save moved a branch other than the resumed one",
    ).toEqual([
      `https://api.github.com/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/git/refs/heads/${encodeURIComponent(BRANCH)}`,
    ]);
    expect(
      requests.filter((r) => r.method === "POST" && /\/git\/refs$/.test(r.url)),
      "the save created a second branch",
    ).toHaveLength(0);
  });
});

test.describe("saving a resumed draft after removing an upload", () => {
  const BRANCH = `scenario-editor/${LOGIN}/half-written`;
  const TEX_PATH = "draft-scenarios/clash/half_written.typ";
  const MAP_2P = "assets/maps/half_written_2p.png";
  const MAP_FILE_2P = "assets/map-files/half_written_2p.map";
  const MAP_3P = "assets/maps/half_written_3p.png";

  test.use({
    githubRoutes: routes([
      ...MEMBER_ROUTES.filter((route) => !route.path.endsWith("/branches")),
      { method: "GET", path: `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/branches`, body: [{ name: BRANCH }] },
      {
        method: "GET",
        path: /\/compare\//,
        body: {
          files: [TEX_PATH, MAP_2P, MAP_FILE_2P, MAP_3P].map((filename) => ({
            filename,
            sha: `${filename}-sha`,
            status: "added",
          })),
        },
      },
      {
        method: "GET",
        path: /\/contents\/draft-scenarios\/clash\/half_written\.typ/,
        body: { content: btoa("% draft\n") },
      },
      // Neither the removed layout nor its map file exists on the default branch.
      { method: "GET", path: /\/contents\//, status: 404, body: { message: "Not Found" } },
      { method: "GET", path: /\/git\/blobs\//, body: { content: btoa("not really a png") } },
      { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
      { method: "GET", path: /\/git\/commits\//, body: { sha: "base-sha", tree: { sha: "base-tree-sha" } } },
      { method: "POST", path: /\/git\/blobs$/, body: { sha: "blob-sha" } },
      { method: "POST", path: /\/git\/trees$/, body: { sha: "new-tree-sha" } },
      { method: "POST", path: /\/git\/commits$/, body: { sha: "new-commit-sha", tree: { sha: "new-tree-sha" } } },
      { method: "PATCH", path: /\/git\/refs\/heads\//, body: { ref: `refs/heads/${BRANCH}` } },
    ]),
  });

  test("the dialog shows the committed layouts, and a removed one is deleted from the branch", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await page.locator("#resume-list .combobox-item").first().click();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);

    await page.locator("#upload-open").click();
    const layouts = page.locator("#upload-maps-names .upload-map");
    await expect(layouts).toHaveCount(2);
    await expect(layouts.nth(0).locator(".upload-rename")).toHaveValue("half_written_2p.png");
    // The committed map file comes back as its save string: every blob here reads "not really a png".
    await expect(layouts.nth(0).locator(".upload-mapfile-input")).toHaveValue("not really a png");
    await layouts.nth(0).locator(".upload-remove").click();
    await page.locator("#upload-done").click();

    const requests = recordGithubRequests(page);
    await page.locator("#github-save").click();
    await expect(page.locator("#status-text")).toContainText(`@${BRANCH}`);

    const treePost = requests.find((r) => r.method === "POST" && /\/git\/trees$/.test(r.url));
    expect(treePost, "the save sent no tree").toBeTruthy();
    const entries: TreeEntry[] = JSON.parse(treePost?.body ?? "{}").tree;
    expect(
      entries
        .filter((entry) => entry.sha === null)
        .map((entry) => entry.path)
        .sort(),
    ).toEqual([MAP_FILE_2P, MAP_2P]);
    expect(entries.map((entry) => entry.path)).toContain(MAP_3P);
  });
});

test.describe("discarding local changes", () => {
  const BRANCH = `scenario-editor/${LOGIN}/half-written`;
  const TEX_PATH = "draft-scenarios/clash/half_written.typ";
  const BRANCH_TEXT = "% draft\n";
  const ASSET_PATH = "assets/images/half_written.png";
  const ASSET_BYTES = "the branch's image";

  test.use({
    githubRoutes: routes([
      ...MEMBER_ROUTES.filter((route) => !route.path.endsWith("/branches")),
      { method: "GET", path: `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/branches`, body: [{ name: BRANCH }] },
      {
        method: "GET",
        path: /\/compare\//,
        body: {
          files: [
            { filename: TEX_PATH, sha: blobSha(BRANCH_TEXT), status: "added" },
            { filename: ASSET_PATH, sha: "asset-sha", status: "added" },
          ],
        },
      },
      {
        method: "GET",
        path: /\/contents\/draft-scenarios\/clash\/half_written\.typ/,
        body: { content: btoa(BRANCH_TEXT) },
      },
      { method: "GET", path: /\/git\/blobs\//, body: { content: btoa(ASSET_BYTES) } },
      { method: "GET", path: /\/contents\//, status: 404, body: { message: "Not Found" } },
      { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } },
    ]),
  });

  async function openAndEdit(page: Page): Promise<void> {
    await signInAs(page);
    await page.locator("#resume-list .combobox-item").first().click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    await page.locator("#header-menu-toggle").click();
    await expect(page.locator("#discard-local")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await editorBox(page).click();
    await page.keyboard.type("x");
    await expect(page.locator("#unsaved-note")).toBeVisible();
  }

  async function openDiscard(page: Page): Promise<void> {
    await chooseFromMenu(page, "discard-local");
    await expect(page.locator("#confirm-dialog")).toBeVisible();
  }

  test("the discard question: its checkbox starts unticked each time, and Cancel keeps the edits", async ({ app }) => {
    const { page } = app;
    await openAndEdit(page);
    await test.step("Cancel keeps the edits", async () => {
      const edited = await editorText(page);
      await openDiscard(page);
      await page.locator("#confirm-cancel").click();
      expect(await editorText(page)).toBe(edited);
      await expect(page.locator("#unsaved-note")).toBeVisible();
    });

    await test.step("Discard waits for the checkbox, which starts unticked each time", async () => {
      await openDiscard(page);
      await expect(page.locator("#confirm-ok")).toBeDisabled();
      await page.locator("#confirm-acknowledge").check();
      await expect(page.locator("#confirm-ok")).toBeEnabled();
      await page.locator("#confirm-cancel").click();
      await openDiscard(page);
      await expect(page.locator("#confirm-acknowledge")).not.toBeChecked();
      await expect(page.locator("#confirm-ok")).toBeDisabled();
    });
  });

  test("confirming restores the branch text, its images and its stored baseline", async ({ app }) => {
    const { page } = app;
    await openAndEdit(page);
    // A local image too, so the reset has staged uploads to throw away.
    await page.locator("#upload-open").click();
    await page
      .locator("#upload-header")
      .setInputFiles({ name: "local.png", mimeType: "image/png", buffer: Buffer.from("a local image") });
    await page.keyboard.press("Escape");
    await openDiscard(page);
    await page.locator("#confirm-acknowledge").check();
    await page.locator("#confirm-ok").click();

    await expect(page.locator("#unsaved-note")).toBeHidden();
    expect(await editorText(page)).toBe(BRANCH_TEXT);
    const staged = await page.evaluate(() =>
      [...globalThis.__state!.uploadedFiles].map(([path, bytes]) => [path, new TextDecoder().decode(bytes)]),
    );
    expect(staged).toEqual([[ASSET_PATH, ASSET_BYTES]]);
    const record = await page.evaluate(async (p) => {
      const { baseSha, text, uploads } = await globalThis.__localStore!.loadRecord(p);
      return { baseSha, text, uploads };
    }, TEX_PATH);
    expect(record.text).toBe(BRANCH_TEXT);
    expect(record.baseSha).toBe(blobSha(BRANCH_TEXT));
    expect(record.uploads).toBeNull();
  });

  test("a failing fetch keeps the edits and says why", async ({ app }) => {
    const { page } = app;
    await openAndEdit(page);
    const edited = await editorText(page);
    await page.route(/\/compare\//, (route) =>
      route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "boom" }) }),
    );
    await openDiscard(page);
    await page.locator("#confirm-acknowledge").check();
    await page.locator("#confirm-ok").click();

    await expect(page.locator("#status-text")).toContainText("500");
    await expect(page.locator("#status-text")).toHaveClass(/bad/);
    expect(await editorText(page)).toBe(edited);
    await expect(page.locator("#unsaved-note")).toBeVisible();
  });
});

test.describe("signing out mid-edit", () => {
  test.use({ githubRoutes: routes(MEMBER_ROUTES) });

  test("returns to welcome and purges the autosaved draft", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
    await page.locator("#scratch-clash").click();
    await page.locator("#scenario-name").fill("Purge Probe");
    await page.locator("#go").click();
    await expect(page.locator("#workspace")).toBeVisible();
    // Typing schedules an autosave; wait for it to land.
    await editorBox(page).click();
    await page.keyboard.type("x");
    await expect
      .poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(":draft:")).length))
      .toBe(1);

    await chooseFromMenu(page, "github-signout");

    await expect(page.locator("#welcome")).toBeVisible();
    await expect(page.locator("#workspace")).toBeHidden();
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(":draft:")))).toEqual([]);
  });
});

test("a template pick puts the typed name into the header", async ({ app }) => {
  const { page } = app;
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill("Kyrre Link");
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  // Polled: the workspace shows before the template text lands in the editor.
  await expect.poll(() => editorText(page)).toContain("title: [Kyrre Link]");
});

test.describe("looking for work to resume", () => {
  let release: () => void = () => {};
  const held = new Promise((resolve) => {
    release = () => resolve(undefined);
  });

  test.use({
    githubRoutes: routes([{ ...MEMBER_ROUTES[0], hold: held }, ...MEMBER_ROUTES.slice(1)]),
  });

  test("shows a spinner while GitHub answers, then clears it", async ({ app }) => {
    const { page } = app;
    await signInAs(page);

    await expect(page.locator("#resume-loading")).toBeVisible();
    await expect(page.locator("#resume-loading .spinner")).toBeVisible();

    release();
    // This user has no branches: the whole block goes away.
    await expect(page.locator("#resume-loading")).toBeHidden();
    await expect(page.locator("#resume-drafts")).toBeHidden();
  });
});

test.describe("opening the app already signed in", () => {
  test.use({ githubRoutes: routes(MEMBER_ROUTES) });

  // An address kept from an earlier sign-in (browser history, a bookmark)
  // still carries GitHub's one-time ?code=. Trading it again fails; the token
  // already stored is still good and must be used, not dropped.
  test("a stale ?code= in the address does not hide this user's work", async ({ app }) => {
    const { page } = app;
    await page.route("https://mission-book-oauth-relay.pages.dev/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          error: "bad_verification_code",
          error_description: "The code passed is incorrect or expired.",
        }),
      }),
    );
    await page.addInitScript(([key, token]) => localStorage.setItem(key, token), [TOKEN_KEY, TOKEN]);
    await page.goto("/web/app/?code=stale-code");

    await expect(page.locator("#github-status")).not.toHaveAttribute("hidden");
    await expect(page.locator("#start-edit")).toBeVisible();
    await expect(page.locator("#status-text")).not.toContainText("sign-in failed");
    expect(new URL(page.url()).search).toBe("");
  });
});

test.describe("opening the app with a revoked token", () => {
  test.use({
    githubRoutes: routes([
      { method: "GET", path: "/user", status: 401, body: { message: "Bad credentials" } },
      ...MEMBER_ROUTES.slice(1),
    ]),
  });

  // GitHub revokes a token on its own (the oldest past ten per user and app,
  // or one unused for a year). The app must not keep showing "signed in".
  test("drops the token and offers sign-in again", async ({ app }) => {
    const { page } = app;
    await signInAs(page);

    await expect(page.locator("#github-signin")).toBeVisible();
    await expect(page.locator("#github-status")).toBeHidden();
    await expect(page.locator("#status-text")).toContainText("Sign in again");
    // addInitScript seeds the token on every load, so check before any reload.
    expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull();
  });
});
