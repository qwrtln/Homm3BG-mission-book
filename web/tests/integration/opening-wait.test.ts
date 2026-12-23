// Tier 2. What the welcome screen shows while a scenario is fetched from
// GitHub: nothing for a fast answer, a spinner after 300 ms, a readable failure.
// Every late answer is held by a promise the test settles.

import type { Locator, Page } from "@playwright/test";

import { UPSTREAM_OWNER, UPSTREAM_REPO } from "../../shared/github-contrib.ts";
import { editorBox } from "../helpers/editor.ts";
import { blobSha, seedLocalRecord } from "../helpers/local-store.ts";
import { expect, type GithubRoute, openScenarioList, test } from "./fixtures.ts";

const LOGIN = "octotester";
const REPO_PATH = `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;
const FIRST_PATH = "draft-scenarios/clash/half_written.typ";
const SECOND_PATH = "draft-scenarios/clash/other_one.typ";

const IDENTITY: GithubRoute[] = [
  { method: "GET", path: "/user", body: { login: LOGIN } },
  {
    method: "GET",
    path: REPO_PATH,
    body: {
      name: UPSTREAM_REPO,
      owner: { login: UPSTREAM_OWNER },
      default_branch: "main",
      permissions: { push: true },
    },
  },
];

/** A member with two unfinished branches, and GitHub answering for both. */
const DRAFT_ROUTES: GithubRoute[] = [
  ...IDENTITY,
  {
    method: "GET",
    path: `${REPO_PATH}/branches`,
    body: [{ name: `scenario-editor/${LOGIN}/half-written` }, { name: `scenario-editor/${LOGIN}/other-one` }],
  },
  {
    method: "GET",
    path: /\/compare\/.*half-written/,
    body: { files: [{ filename: FIRST_PATH, sha: "first-sha", status: "added" }] },
  },
  {
    method: "GET",
    path: /\/compare\/.*other-one/,
    body: { files: [{ filename: SECOND_PATH, sha: "second-sha", status: "added" }] },
  },
  { method: "GET", path: /\/contents\//, body: { content: btoa("% draft\n") } },
  { method: "GET", path: /\/pulls/, body: [] },
];

/** A member editing a published scenario; `branch` says whether an earlier edit branch exists. */
function editRoutes({ branch }: { branch: boolean }): GithubRoute[] {
  return [
    ...IDENTITY,
    { method: "GET", path: `${REPO_PATH}/branches`, body: [] },
    branch
      ? { method: "GET", path: /\/git\/ref\/heads\//, body: { object: { sha: "base-sha" } } }
      : { method: "GET", path: /\/git\/ref\/heads\//, status: 404, body: { message: "Not Found" } },
    { method: "GET", path: /\/contents\//, body: { content: btoa("% the branch's copy\n") } },
  ];
}

/** Playwright reads a bare array given to test.use() as a tuple, so it is wrapped. See github.test.ts. */
function routes(list: GithubRoute[]): [GithubRoute[], { scope: "test"; option: true }] {
  return [list, { scope: "test", option: true }];
}

async function signInAs(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem("github_token", "gh-tier2-token"));
  await page.reload();
}

/**
 * Holds every request whose URL matches until release(), then lets the earlier
 * stubs answer it, or answers it with `fail`.
 */
async function hold(page: Page, url: RegExp): Promise<{ seen: string[]; release: (fail?: number) => void }> {
  const seen: string[] = [];
  let settle: (fail?: number) => void = () => {};
  const held = new Promise<number | undefined>((resolve) => {
    settle = resolve;
  });
  await page.route(url, async (route) => {
    seen.push(route.request().url());
    const fail = await held;
    if (fail === undefined) await route.fallback();
    else await route.fulfill({ status: fail, contentType: "application/json", body: '{"message":"Server Error"}' });
  });
  return { seen, release: (fail) => settle(fail) };
}

/** Records, from now on, whether a spinner ever appears in the resume list or a picker button. */
async function watchSpinners(page: Page): Promise<() => Promise<boolean>> {
  await page.evaluate(() => {
    const selector = "#resume-list .spinner, #go .spinner, #edit-branch-prompt .spinner";
    new MutationObserver(() => {
      if (document.querySelector(selector)) document.body.dataset.sawSpinner = "yes";
    }).observe(document.body, { subtree: true, childList: true });
  });
  return () => page.evaluate(() => document.body.dataset.sawSpinner === "yes");
}

function row(page: Page, name: string): Locator {
  return page.locator("#resume-list .resume-row", { hasText: name });
}

test.describe("resuming a draft from GitHub", () => {
  test.use({ githubRoutes: routes(DRAFT_ROUTES) });

  test("a late answer shows a spinner on the clicked row only, without moving the list", async ({ app }) => {
    const { page, errors } = app;
    await signInAs(page);
    const clicked = row(page, "Half Written");
    const other = row(page, "Other One");
    await expect(other).toBeVisible();
    const before = await clicked.boundingBox();
    const contents = await hold(page, /\/contents\//);

    await clicked.locator(".combobox-item").click();

    await expect(clicked.locator(".spinner")).toBeVisible();
    await expect(clicked).toContainText("Opening…");
    await expect(clicked).not.toContainText("On GitHub");
    await expect(clicked).toHaveAttribute("aria-busy", "true");
    await expect(page.locator("#opening-status")).toHaveText("Opening Half Written (Clash)…");
    await expect(page.locator("#opening-status")).toHaveAttribute("aria-live", "polite");
    expect((await clicked.boundingBox())?.height).toBe(before?.height);
    await expect(other.locator(".spinner")).toHaveCount(0);
    await expect(other).not.toHaveAttribute("aria-busy", "true");
    await expect(other.locator(".combobox-item")).toHaveAttribute("aria-disabled", "true");
    await expect(other.locator(".resume-delete")).toHaveAttribute("aria-disabled", "true");
    await expect(clicked.locator(".resume-delete")).toHaveAttribute("aria-disabled", "true");

    contents.release();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(editorBox(page)).toContainText("% draft");
    expect(errors).toEqual([]);
  });

  test("a fast answer shows no spinner", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    await expect(row(page, "Half Written")).toBeVisible();
    const sawSpinner = await watchSpinners(page);

    await row(page, "Half Written").locator(".combobox-item").click();

    await expect(page.locator("#workspace")).toBeVisible();
    expect(await sawSpinner()).toBe(false);
  });

  test("while one opens, other clicks do nothing: one fetch, no delete question", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    const clicked = row(page, "Half Written").locator(".combobox-item");
    const other = row(page, "Other One");
    await expect(other).toBeVisible();
    const contents = await hold(page, /\/contents\//);

    // dispatchEvent reaches the handlers whatever the look says.
    await clicked.click();
    await clicked.dispatchEvent("click");
    await other.locator(".combobox-item").dispatchEvent("click");
    await other.locator(".resume-delete").dispatchEvent("click");

    await expect(row(page, "Half Written").locator(".spinner")).toBeVisible();
    await expect(page.locator("#confirm-dialog")).toBeHidden();
    expect(contents.seen).toHaveLength(1);

    contents.release();
    await expect(page.locator("#workspace")).toBeVisible();
    expect(contents.seen).toHaveLength(1);
  });

  test("a failure is readable on the welcome screen, and the row works again", async ({ app }) => {
    const { page } = app;
    await signInAs(page);
    const clicked = row(page, "Half Written");
    await expect(clicked).toBeVisible();
    const contents = await hold(page, /\/contents\//);

    await clicked.locator(".combobox-item").click();
    await expect(clicked.locator(".spinner")).toBeVisible();
    contents.release(500);

    await expect(page.locator("#resume-error")).toBeVisible();
    await expect(page.locator("#resume-error")).toContainText("500");
    await expect(page.locator("#workspace")).toBeHidden();
    await expect(clicked.locator(".spinner")).toHaveCount(0);
    await expect(clicked).toContainText("On GitHub");
    await expect(page.locator("#opening-status")).toHaveText("");
    await expect(row(page, "Other One").locator(".combobox-item")).not.toHaveAttribute("aria-disabled", "true");

    await page.unroute(/\/contents\//);
    await clicked.locator(".combobox-item").click();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("#resume-error")).toBeHidden();
  });

  test("nothing spins while the question about two versions waits, and Cancel frees the list", async ({ app }) => {
    const { page } = app;
    await seedLocalRecord(page, FIRST_PATH, { text: "% mine\n", baseSha: blobSha("% older\n") });
    await signInAs(page);
    const clicked = row(page, "Half Written");
    await expect(clicked).toContainText("Changed on GitHub and here");
    const contents = await hold(page, /\/contents\//);

    await clicked.locator(".combobox-item").click();
    await expect(clicked.locator(".spinner")).toBeVisible();
    contents.release();

    await expect(page.locator("#confirm-dialog")).toBeVisible();
    await expect(page.locator("#resume-list .spinner")).toHaveCount(0);
    await expect(page.locator("#opening-status")).toHaveText("");

    await page.keyboard.press("Escape");
    await expect(page.locator("#confirm-dialog")).toBeHidden();
    await expect(clicked.locator(".combobox-item")).not.toHaveAttribute("aria-disabled", "true");
    await clicked.locator(".combobox-item").click();
    await expect(page.locator("#confirm-dialog")).toBeVisible();
  });
});

/** Signs in, switches to edit mode and picks the first scenario. Returns its repository path. */
async function pickForEdit(page: Page): Promise<string> {
  await signInAs(page);
  await page.locator("#start-edit").click();
  const results = await openScenarioList(page);
  const path = (await results.first().getAttribute("data-path")) as string;
  await results.first().dispatchEvent("mousedown");
  return path;
}

test.describe("opening a scenario to edit", () => {
  test.use({ githubRoutes: routes(editRoutes({ branch: false })) });

  test("Open editor spins while the answer is late, and asks once", async ({ app }) => {
    const { page } = app;
    await pickForEdit(page);
    const lookup = await hold(page, /\/git\/ref\/heads\//);

    await page.locator("#go").click();
    await page.locator("#go").dispatchEvent("click");

    await expect(page.locator("#go .spinner")).toBeVisible();
    await expect(page.locator("#go")).toHaveAttribute("aria-busy", "true");
    await expect(page.locator("#opening-status")).toHaveText(/^Opening .+…$/);

    lookup.release();
    await expect(page.locator("#workspace")).toBeVisible();
    expect(lookup.seen).toHaveLength(1);
  });

  test("a fast answer shows no spinner", async ({ app }) => {
    const { page } = app;
    await pickForEdit(page);
    const sawSpinner = await watchSpinners(page);

    await page.locator("#go").click();

    await expect(page.locator("#workspace")).toBeVisible();
    expect(await sawSpinner()).toBe(false);
  });

  test("a failure ends the spinner and frees the button", async ({ app }) => {
    const { page } = app;
    await pickForEdit(page);
    const lookup = await hold(page, /\/git\/ref\/heads\//);

    await page.locator("#go").click();
    await expect(page.locator("#go .spinner")).toBeVisible();
    lookup.release(500);

    await expect(page.locator("#go-hint")).toContainText("500");
    await expect(page.locator("#go .spinner")).toHaveCount(0);
    await expect(page.locator("#go")).toBeEnabled();
  });
});

test.describe("the question about an earlier edit", () => {
  test.use({ githubRoutes: routes(editRoutes({ branch: true })) });

  test("Continue my edit spins in place while the branch is read", async ({ app }) => {
    const { page } = app;
    await pickForEdit(page);
    await page.locator("#go").click();
    await expect(page.locator("#edit-branch-prompt")).toBeVisible();
    await expect(page.locator("#go .spinner")).toHaveCount(0);
    const contents = await hold(page, /\/contents\//);

    await page.locator("#edit-continue").click();
    await page.locator("#edit-continue").dispatchEvent("click");
    await page.locator("#edit-start-over").dispatchEvent("click");

    await expect(page.locator("#edit-continue .spinner")).toBeVisible();
    await expect(page.locator("#edit-continue")).toHaveAttribute("aria-busy", "true");
    await expect(page.locator("#edit-start-over .spinner")).toHaveCount(0);
    await expect(page.locator("#edit-start-over")).toBeDisabled();

    contents.release();
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(editorBox(page)).toContainText("the branch's copy");
    expect(contents.seen).toHaveLength(1);
  });

  test("Start over from main spins in place while the book's copy is read", async ({ app }) => {
    const { page } = app;
    const path = await pickForEdit(page);
    await page.locator("#go").click();
    await expect(page.locator("#edit-branch-prompt")).toBeVisible();
    const source = await hold(page, new RegExp(`/repo/${path}$`));

    await page.locator("#edit-start-over").click();

    await expect(page.locator("#edit-start-over .spinner")).toBeVisible();
    await expect(page.locator("#edit-continue .spinner")).toHaveCount(0);

    source.release();
    await expect(page.locator("#workspace")).toBeVisible();
    expect(source.seen).toHaveLength(1);
  });
});
