// The phrases of the Mission Book's finished scenarios, for the phrasebook
// dialog. vite.config.ts builds them into the app as virtual:phrasebook.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { mergePhrases, type Phrase } from "./shared/phrasebook.ts";

/** The Mission Book's scenario folders. Drafts and templates hold wording nobody has vetted yet. */
const SCENARIO_FOLDERS = ["clash", "coops", "campaigns"];

/**
 * Reads the phrases from a checkout of the repository.
 *
 * @param root the repository root
 */
export function phrasebook(root: string): Phrase[] {
  // Tracked files only, and English only: po4a generates the translated/ copies from it.
  const files = execFileSync("git", ["ls-files", "-z", "--", ...SCENARIO_FOLDERS], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter((path) => path.endsWith(".typ") && !path.split("/").includes("translated"));
  const scenarios: { path: string; source: string }[] = [];
  // A source git lists but the checkout lacks, mid-rename, adds nothing.
  for (const path of files) {
    try {
      scenarios.push({ path, source: readFileSync(join(root, path), "utf8") });
    } catch {}
  }
  return mergePhrases(scenarios);
}
