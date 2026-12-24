// Playwright configuration for the tier-2 integration suite. Chromium only,
// headless by default, backed by the repository's own dependency-free static
// server (driver/serve.ts -> driver/static-server.ts) rather than any
// Playwright-managed web server implementation. The webServer command builds
// the app before serving, since a fresh clone or CI checkout has no web/dist/,
// and the tests run against the production output.

import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PORT || 8322;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./integration",
  testMatch: "**/*.test.ts",
  // The slowest test takes a few seconds; a stuck one must not hold a worker for long.
  timeout: 45000,
  // Each test gets its own context and page, so tests in one file are
  // independent and may run together.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The page is ready faster than Playwright's default of half the cores can load it.
  workers: process.env.CI ? "100%" : undefined,
  // Recording a trace slows every test, so CI records one only when it repeats a
  // failed test. A test that passes on the repeat still fails the run.
  retries: process.env.CI ? 1 : 0,
  failOnFlakyTests: !!process.env.CI,
  // On CI: "list" for the job log, "github" for inline annotations on the diff,
  // and an html report uploaded as an artifact, so a red run is diagnosable
  // without a rerun.
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    // No fades: opening the workspace otherwise waits for one every time. A test
    // about motion sets "no-preference" itself.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run build && node tests/driver/serve.ts",
    cwd: "..",
    url: `${BASE_URL}/web/app/`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
  },
});
