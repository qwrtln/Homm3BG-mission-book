// Tier 2. The "Scenario language" choice and the picker that follows it. The
// translated copies are generated from the .po files and absent from a fresh
// checkout, so every request for one is answered here.

import type { Page } from "@playwright/test";
import { UPSTREAM_OWNER, UPSTREAM_REPO } from "../../shared/github-contrib.ts";
import { editorText } from "../helpers/editor.ts";
import { expect, type GithubRoute, openScenarioList, test } from "./fixtures.ts";

const MARKER = '#set text(lang: "pl")';

/** A scenario as po4a leaves it: no language line. Its title tells its path. */
function source(path: string): string {
  return `#import "/lib/book.typ": *

#scenario(
  type: [Scenariusz],
  title: [PL ${path}],
)

Treść.
`;
}

async function stubPolish(page: Page): Promise<void> {
  await page.route("**/repo/**/translated/pl/**", (route) => {
    const path = new URL(route.request().url()).pathname.split("/repo/")[1];
    return route.fulfill({ contentType: "text/plain; charset=utf-8", body: source(path) });
  });
  await page.route("**/repo/templates/pl/**", (route) =>
    route.fulfill({
      contentType: "text/plain; charset=utf-8",
      body: source("blank").replace("\n\n#scenario", `\n\n${MARKER}\n\n#scenario`),
    }),
  );
}

const listedPaths = (page: Page) =>
  page
    .locator("#search-results .combobox-item")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-path")));

test("the language choice decides what is listed and what opens, and survives a reload", async ({ app }) => {
  const { page, errors } = app;
  await stubPolish(page);
  const choice = page.locator("#language-choice");
  const polish = choice.locator("input[value='pl']");
  const search = page.locator("#search");

  await test.step("switching drops a picked scenario", async () => {
    const results = await openScenarioList(page);
    await results.first().dispatchEvent("mousedown");
    await expect(search).not.toHaveValue("");
    await expect(choice).not.toContainText("pull request");
    await polish.check();
    await expect(choice).toContainText("you cannot open a pull request");
    await expect(search).toHaveValue("");
    await expect(page.locator("#go")).toBeDisabled();
  });

  await test.step("only Polish scenarios are listed", async () => {
    await openScenarioList(page);
    const paths = await listedPaths(page);
    expect(paths.filter((path) => !path?.includes("/translated/pl/"))).toEqual([]);
  });

  await test.step("a blank pick follows the language", async () => {
    await choice.locator("input[value='en']").check();
    await page.locator("#scratch-clash").click();
    await polish.check();
    await expect(page.locator("#scratch-clash")).toHaveAttribute("aria-pressed", "true");
    await page.locator("#scenario-name").fill("Pusta Mapa");
    await page.locator("#go").click();
    await expect.poll(() => editorText(page)).toContain("title: [Pusta Mapa]");
    expect(await editorText(page)).toContain(MARKER);
  });

  await test.step("the choice survives a reload, and a copy carries the marker", async () => {
    // Without the address, which would reopen the draft just made.
    await page.goto("/web/app/");
    await expect(polish).toBeChecked();
    const results = await openScenarioList(page);
    await results.first().dispatchEvent("mousedown");
    await page.locator("#scenario-name").fill("Moja Kopia");
    await page.locator("#go").click();
    await expect.poll(() => editorText(page)).toContain("title: [Moja Kopia]");
    expect(await editorText(page)).toContain(`#import "/lib/book.typ": *\n\n${MARKER}\n`);
    await expect(page).toHaveURL(/#\/drafts\/[a-z]+\/[^/]+$/);
  });

  expect(errors).toEqual([]);
});

/** test.use() takes a bare array for a [value, options] pair, so a route list is wrapped. */
function wrapped(list: GithubRoute[]): [GithubRoute[], { scope: "test"; option: true }] {
  return [list, { scope: "test", option: true }];
}

test.describe("signed in as a member", () => {
  const repoPath = `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;
  const repo = { name: UPSTREAM_REPO, owner: { login: UPSTREAM_OWNER }, default_branch: "main" };
  const routes: GithubRoute[] = [
    { method: "GET", path: "/user", body: { login: "octotester" } },
    { method: "GET", path: repoPath, body: { ...repo, permissions: { push: true } } },
    { method: "GET", path: `${repoPath}/branches`, body: [] },
  ];
  test.use({ githubRoutes: wrapped(routes) });

  test("edit mode lists sources only, and the language choice is out of reach", async ({ app }) => {
    const { page } = app;
    await stubPolish(page);
    await page.addInitScript(() => localStorage.setItem("github_token", "gh-tier2-token"));
    await page.reload();
    await page.locator("#language-choice input[value='pl']").check();
    await openScenarioList(page);
    await page.locator("#start-edit").click();

    await expect(page.locator("#language-choice")).toHaveAttribute("inert", "");
    await openScenarioList(page);
    const paths = await listedPaths(page);
    expect(paths.filter((path) => path?.includes("/translated/"))).toEqual([]);
    expect(paths.some((path) => path?.startsWith("clash/"))).toBe(true);
  });
});
