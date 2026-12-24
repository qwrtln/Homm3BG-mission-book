// Tier 2. Opening a scenario builds it at once, with no press, and picking one
// warms the compiler on it. An old .tex draft does not build: latex-draft.test.ts.

import type { Page } from "@playwright/test";
import { UPSTREAM_OWNER, UPSTREAM_REPO } from "../../shared/github-contrib.ts";
import { editorText } from "../helpers/editor.ts";
import { BUILT_STATUS, engineCalls, expect, type GithubRoute, openCreate, openScenarioList, test } from "./fixtures.ts";
import { enterWorkspace, holdCompiles } from "./workspace.ts";

const LOGIN = "test-user";
const REPO_PATH = `/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}`;

/** A signed-in member with no earlier edit branch. */
const MEMBER_ROUTES: GithubRoute[] = [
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
  { method: "GET", path: `${REPO_PATH}/branches`, body: [] },
  { method: "GET", path: /\/git\/ref\/heads\/.*updates/, status: 404, body: { message: "Not Found" } },
];

/** The requests of one kind the app sent the compiler worker. */
async function requests(page: Page, method: "Worker.compile" | "Worker.warm"): Promise<StubCompileOptions[]> {
  const calls = await engineCalls(page);
  return calls.filter((call) => call.method === method).map((call) => call.args[0] as StubCompileOptions);
}

async function openBlankClash(page: Page, name: string): Promise<void> {
  await openCreate(page);
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill(name);
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
}

test("opening a picked scenario builds it once, with no press", async ({ app }) => {
  const { page, errors } = app;
  await enterWorkspace(page);

  const sent = await requests(page, "Worker.compile");
  expect(sent).toHaveLength(1);
  expect(sent[0].files.map((file) => file.content)).toContain(await editorText(page));
  expect(errors).toEqual([]);
});

test("the wizard's new scenario builds once, with no press", async ({ app }) => {
  const { page, errors } = app;
  await page.locator("#start-wizard").click();
  await page.locator("#wizard-name").fill("Wizard Probe");
  await page.locator("#wizard-category").getByLabel("Clash").check();
  await page.locator("#wizard-next").click();
  await page.locator("#wizard-next").click(); // Skip the lore
  await page.locator("#wizard-rounds button[data-value='12']").click();
  await page.locator("#wizard-next").click();
  // The nine panes left. The prefilled Starting Units are cleared, the rest skipped.
  for (const pane of ["resources", "units", "buildings", "pool", "map", "conditions", "events", "rules", "maps"]) {
    await expect(page.locator(`#wizard-pane-${pane}`)).toBeVisible();
    if (pane === "units") await page.locator("#wizard-units").fill("");
    await page.locator("#wizard-next").click();
  }

  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  await expect(page.locator("#pdf-body canvas.pdf-page")).toHaveCount(3);
  // The wizard's preview builds too, under a path of its own.
  const own = (await requests(page, "Worker.compile")).filter(
    ({ inputs }) => inputs.scenario === "draft-scenarios/clash/wizard_probe",
  );
  expect(own).toHaveLength(1);
  expect(errors).toEqual([]);
});

test.describe("editing an existing scenario", () => {
  // Playwright reads a bare array given to test.use() as a [value, options] tuple.
  const routes: [GithubRoute[], { scope: "test"; option: true }] = [MEMBER_ROUTES, { scope: "test", option: true }];
  test.use({ githubRoutes: routes });

  test("builds it once, with no press", async ({ app }) => {
    const { page, errors } = app;
    await page.addInitScript(() => localStorage.setItem("github_token", "test-token"));
    await page.reload();
    await page.locator("#start-edit").click();
    const results = await openScenarioList(page);
    await results.first().dispatchEvent("mousedown");
    await page.locator("#go").click();

    await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
    await expect(page.locator("#pdf-body canvas.pdf-page")).toHaveCount(3);
    expect(await requests(page, "Worker.compile")).toHaveLength(1);
    // The missing edit branch answers 404, which the console reports.
    expect(errors.filter((message) => !message.includes("status of 404"))).toEqual([]);
  });
});

test("picking a scenario warms the compiler once, and a blank template does not", async ({ app }) => {
  const { page, errors } = app;
  const results = await openScenarioList(page);
  const path = (await results.first().getAttribute("data-path")) as string;
  await results.first().click();
  // The same pick again: an emptied search box lists every scenario.
  await page.locator("#search").fill("");
  await openScenarioList(page);
  await results.first().click();
  await page.locator("#search").press("Escape");
  await page.locator("#scratch-clash").click();

  const warmed = await requests(page, "Worker.warm");
  expect(warmed).toHaveLength(1);
  expect(warmed[0].inputs.scenario).toBe(path.replace(/\.typ$/, ""));
  expect(await requests(page, "Worker.compile"), "a pick built").toEqual([]);
  expect(errors).toEqual([]);
});

test("a scenario opened while another one's build hangs is the only one shown", async ({ app }) => {
  const { page, errors } = app;
  const release = await holdCompiles(page);
  // The first scenario's build fails: if its answer reached the page, the error would show.
  await page.evaluate(() => {
    globalThis.__stubCompileResult = (options) =>
      options.inputs.scenario.endsWith("first_probe")
        ? { pdf: null, diagnostics: [{ path: "", range: "", severity: "error", message: "stale answer" }] }
        : { pdf: new Uint8Array(globalThis.__stubPdfBytes), diagnostics: [] };
  });
  await openBlankClash(page, "First Probe");
  await expect.poll(async () => (await requests(page, "Worker.compile")).length).toBe(1);

  await page.locator("#back-to-welcome").click();
  await openBlankClash(page, "Second Probe");
  await release();

  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  await expect(page.locator("#pdf-body canvas.pdf-page")).toHaveCount(3);
  await expect(page.locator("#error-panel")).toBeHidden();
  const sent = await requests(page, "Worker.compile");
  expect(sent.map((request) => request.inputs.scenario.split("/").pop())).toEqual(["first_probe", "second_probe"]);
  expect(await page.evaluate(() => globalThis.__state?.pdfPath)).toBe("draft-scenarios/clash/second_probe.typ");
  expect(errors).toEqual([]);
});

test("a first build says how far the download is", async ({ app }) => {
  const { page, errors } = app;
  const release = await holdCompiles(page);
  await enterWorkspace(page, { wait: false });
  const send = (download: { compiler: number; done: number; total: number }) =>
    page.evaluate((data) => globalThis.__stubEngine?.reply({ type: "progress", ...data }), download);

  await send({ compiler: 45, done: 1, total: 9 });
  await expect(page.locator("#status-text")).toHaveText("Downloading the compiler, 45%…");
  await send({ compiler: 100, done: 3, total: 9 });
  await expect(page.locator("#status-text")).toHaveText("Downloading the book, 3 of 9 files…");
  await send({ compiler: 100, done: 9, total: 9 });
  await expect(page.locator("#status-text")).toHaveText("Compiling…");

  await release();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
  expect(errors).toEqual([]);
});
