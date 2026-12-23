// The repository's text files, as the page reads them. The compiler's worker
// fetches what a build needs by itself.

import { REPO } from "./config.ts";

/** Fetches one repository file's text by its repository-relative path. */
export async function fetchRepoText(path: string, signal?: AbortSignal): Promise<string> {
  const response = await fetch(`${REPO}/${path}`, { signal });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.text();
}
