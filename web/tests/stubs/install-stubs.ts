// Playwright request interception for tier-2 tests. Installs three independent
// stubs on a page:
//
//   - installEngineStub:  replaces the compiler's worker with
//     typst-worker-stub.js, so no WASM compiler ever loads in a browser test.
//   - installGithubStub:  replaces api.github.com calls with canned
//     responses, so no test makes a real network call to GitHub.
//   - forbidRawDownloads:  records a request to raw.githubusercontent.com as a
//     page error, since the app must make none.
//   - turnAutoBuildOff:  no build starts that a test did not ask for.
//
// The routing stubs each register their own page.route(); Playwright dispatches routes in
// registration order and lets each handler decide whether to fulfill or fall
// through, so no shared router, no Fetch.enable, and no manual continue are
// needed.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { Page } from "@playwright/test";

const STUB_DIR = dirname(fileURLToPath(import.meta.url));
const ENGINE_STUB_PATH = join(STUB_DIR, "typst-worker-stub.js");

export interface GithubRoute {
  /** HTTP method to match, case-insensitive. Omit to match any method. */
  method?: string;
  /**
   * Matched against the request URL's pathname (and query string, for a
   * RegExp). A string must match exactly.
   */
  path: string | RegExp;
  /** HTTP status to respond with. Defaults to 200. */
  status?: number;
  /** Response body. A non-string value is JSON-serialized; a string is sent as-is. */
  body?: unknown;
  /** The response waits until this settles, so a test can observe the in-flight state and release it. */
  hold?: Promise<unknown>;
  /**
   * Extra response headers. "Content-Type" defaults to "application/json" for
   * a non-string body and "text/plain" for a string body.
   */
  headers?: Record<string, string>;
}

/**
 * Stands typst-worker-stub.js in for the compiler's worker, for every page
 * load from here on, so no WASM compiler ever loads.
 * @param page - the page to install the stub on.
 * @returns resolves once the stub is registered.
 */
export async function installEngineStub(page: Page): Promise<void> {
  await page.addInitScript({ path: ENGINE_STUB_PATH });
}

/**
 * Installs interception for api.github.com: matching requests are fulfilled
 * from `routes` (first match wins); an unmatched api.github.com request is
 * fulfilled with a loud 599 instead of reaching the real API.
 * @param page - the page to install the stub on.
 * @param routes - ordered list of routes to match against.
 * @returns resolves once interception is active.
 */
export async function installGithubStub(page: Page, routes: GithubRoute[]): Promise<void> {
  await page.route(
    (url) => url.hostname === "api.github.com",
    async (route) => {
      const request = route.request();
      const method = request.method().toUpperCase();
      const url = new URL(request.url());
      const match = routes.find((candidate) => matchesRoute(candidate, method, url));

      if (match) {
        const { status, headers, body } = renderRoute(match);
        if (match.hold) await match.hold;
        await route.fulfill({ status, headers, body });
        return;
      }

      const diagnostic = `Unstubbed GitHub API request: ${method} ${url.href}`;
      await route.fulfill({
        status: 599,
        contentType: "text/plain",
        body: diagnostic,
      });
    },
  );
}

/**
 * The app must make no request to raw.githubusercontent.com. Each one is
 * recorded as a page error and answered with a 404, so none reaches the network.
 * @param page - the page to watch.
 * @param errors - the page's error list.
 */
export async function forbidRawDownloads(page: Page, errors: string[]): Promise<void> {
  await page.route(
    (url) => url.hostname === "raw.githubusercontent.com",
    async (route) => {
      errors.push(`The app requested ${route.request().url()}`);
      await route.fulfill({ status: 404, contentType: "text/plain", body: "Not in tests" });
    },
  );
}

/**
 * Switches "Build as you type" off before the page loads, unless the browser
 * already holds a choice.
 * @param page - the page to set up.
 */
export async function turnAutoBuildOff(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const key = "wasm-scenario-builder:auto-build";
    try {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, "off");
    } catch {
      /* blocked storage: the app's default applies */
    }
  });
}

/**
 * Marks the dialog that follows a download as dismissed before the page loads,
 * unless the browser already holds a value.
 * @param page - the page to set up.
 */
export async function muteDownloadCallout(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const key = "wasm-scenario-builder:download-callout";
    try {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, "never");
    } catch {
      /* blocked storage: the app's default applies */
    }
  });
}

/**
 * Marks the dialog that follows a contributor's save as just shown before the
 * page loads, so it stays away.
 * @param page - the page to set up.
 * @param branch - the branch the test saves to.
 */
export async function muteSubmitReminder(page: Page, branch: string): Promise<void> {
  await page.addInitScript((name) => {
    try {
      localStorage.setItem("wasm-scenario-builder:submit-reminder", JSON.stringify({ [name]: Date.now() }));
    } catch {
      /* blocked storage: the app's default applies */
    }
  }, branch);
}

/**
 * Checks whether a route matches a paused request's method and URL.
 * @param route - the candidate route.
 * @param method - the request's HTTP method, upper-cased.
 * @param url - the request's parsed URL.
 * @returns true if the route matches.
 */
function matchesRoute(route: GithubRoute, method: string, url: URL): boolean {
  if (route.method && route.method.toUpperCase() !== method) return false;
  if (typeof route.path === "string") {
    return url.pathname === route.path;
  }
  return route.path.test(url.pathname + url.search);
}

/**
 * Renders a matched route into the fields route.fulfill needs.
 * @param route - the matched route.
 * @returns the response to send back.
 */
function renderRoute(route: GithubRoute): { status: number; headers: Record<string, string>; body: string } {
  const status = route.status ?? 200;
  const isStringBody = typeof route.body === "string";
  const body = isStringBody ? (route.body as string) : JSON.stringify(route.body ?? null);
  const contentType = isStringBody ? "text/plain" : "application/json";
  const headers = { "Content-Type": contentType, ...(route.headers ?? {}) };
  return { status, headers, body };
}
