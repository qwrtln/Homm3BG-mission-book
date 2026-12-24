// Tier 2. The dialog that follows a PDF or project download: when it shows,
// when it stays away, and what its links and buttons do.

import type { Locator, Page } from "@playwright/test";

import { UPSTREAM_OWNER, UPSTREAM_REPO } from "../../shared/github-contrib.ts";
import { expect, type GithubRoute, test } from "./fixtures.ts";
import { enterWorkspace } from "./workspace.ts";

const KEY = "wasm-scenario-builder:download-callout";
const DAY = 24 * 60 * 60 * 1000;

const callout = (page: Page): Locator => page.getByRole("dialog", { name: "Did you enjoy using the builder?" });

const saved = (page: Page): Promise<string | null> => page.evaluate((key) => localStorage.getItem(key), KEY);

/** Forgets every showing, as in a browser that never saw the dialog. */
const forget = (page: Page): Promise<void> => page.evaluate((key) => localStorage.removeItem(key), KEY);

/** Makes the last showing 30 days old. */
const age = (page: Page): Promise<void> =>
  page.evaluate(([key, days]) => localStorage.setItem(key, String(Date.now() - days)), [KEY, 30 * DAY] as const);

/** Opens a scenario in a browser that never saw the dialog, with a clock the test moves. */
async function start(page: Page): Promise<void> {
  await enterWorkspace(page);
  await forget(page);
  await page.clock.install();
}

/** Downloads from the menu, then passes the dialog's delay. */
async function download(page: Page, item: "pdf" | "project"): Promise<void> {
  await page.locator("#download").click();
  await Promise.all([page.waitForEvent("download"), page.locator(`#download-${item}`).click()]);
  if (item === "project") await expect(page.locator("#status-text")).toHaveText(/^Saved /);
  await page.clock.runFor(1500);
}

test("the dialog follows a download, at most once in 30 days, until it is dismissed for good", async ({ app }) => {
  const { page, errors } = app;
  await start(page);

  await test.step("a PDF download shows it, with the links and the project button", async () => {
    await download(page, "pdf");
    await expect(callout(page)).toBeVisible();
    await expect(callout(page).locator("li a")).toHaveText([
      "Chat on Discord",
      "Discuss on BoardGameGeek",
      "Open an issue on GitHub",
    ]);
  });

  await test.step("Download project inside it saves the zip and leaves it open", async () => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#callout-project").click()]);
    expect(file.suggestedFilename()).toMatch(/_project\.zip$/);
    await page.clock.runFor(1500);
    await expect(callout(page)).toBeVisible();
  });

  await test.step("after Close, the next download does not show it", async () => {
    await page.locator("#callout-close").click();
    await expect(callout(page)).toBeHidden();
    await download(page, "pdf");
    await expect(callout(page)).toBeHidden();
  });

  await test.step("30 days later a project download shows it, without the project button", async () => {
    await age(page);
    await download(page, "project");
    await expect(callout(page)).toBeVisible();
    await expect(page.locator("#callout-project")).toHaveCount(0);
  });

  await test.step("closed with Don't show again ticked, it never comes back", async () => {
    await page.getByRole("checkbox", { name: "Don't show again" }).check();
    await expect(callout(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(callout(page)).toBeHidden();
    await expect.poll(() => saved(page)).toBe("never");
    await download(page, "pdf");
    await expect(callout(page)).toBeHidden();
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("a followed link dismisses the dialog, and its sign-in opens the sign-in dialog", async ({ app }) => {
  const { page, errors } = app;
  await start(page);

  await test.step("sign in with GitHub swaps it for the sign-in dialog", async () => {
    await download(page, "pdf");
    await page.locator("#callout-signin").click();
    await expect(callout(page)).toBeHidden();
    await expect(page.getByRole("dialog", { name: "Sign in" })).toBeVisible();
    await page.keyboard.press("Escape");
  });

  await test.step("a link opens a new tab and dismisses the dialog for good", async () => {
    await age(page);
    await download(page, "pdf");
    await page.context().route("https://discord.gg/**", (route) => route.abort());
    const popup = page.waitForEvent("popup");
    await page.locator("#callout-discord").click();
    await (await popup).close();
    await expect(callout(page)).toBeHidden();
    await expect.poll(() => saved(page)).toBe("never");
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("a failed project download and an open dialog keep it away", async ({ app }) => {
  const { page } = app;
  await start(page);

  await test.step("a failed download", async () => {
    await page.evaluate(() => {
      const create = URL.createObjectURL;
      URL.createObjectURL = () => {
        URL.createObjectURL = create;
        throw new Error("no room");
      };
    });
    await page.locator("#download").click();
    await page.locator("#download-project").click();
    await expect(page.locator("#status-text")).toHaveText(/^The project download failed/);
    await page.clock.runFor(1500);
    await expect(callout(page)).toBeHidden();
    expect(await saved(page)).toBeNull();
  });

  await test.step("another dialog that opened meanwhile", async () => {
    await page.locator("#download").click();
    await Promise.all([page.waitForEvent("download"), page.locator("#download-pdf").click()]);
    await page.locator("#upload-open").click();
    await page.clock.runFor(1500);
    await expect(callout(page)).toBeHidden();
    expect(await saved(page)).toBeNull();
  });
});

test.describe("a project member", () => {
  const repository = `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;
  const member: GithubRoute[] = [
    { method: "GET", path: "/user", body: { login: "octotester" } },
    {
      method: "GET",
      path: repository,
      body: {
        name: UPSTREAM_REPO,
        owner: { login: UPSTREAM_OWNER },
        default_branch: "main",
        permissions: { push: true },
      },
    },
    { method: "GET", path: `${repository}/branches`, body: [] },
  ];
  // Playwright reads a bare array as a [value, options] tuple, so the list is wrapped.
  const routes: [GithubRoute[], { scope: "test"; option: true }] = [member, { scope: "test", option: true }];
  test.use({ githubRoutes: routes });

  test("never sees the dialog", async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => localStorage.setItem("github_token", "gh-tier2-token"));
    await page.reload();
    await expect(page.locator("#start-edit")).toBeVisible();
    await start(page);
    await download(page, "pdf");
    await expect(callout(page)).toBeHidden();
    expect(await saved(page)).toBeNull();
  });
});
