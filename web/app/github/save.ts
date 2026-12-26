import { flushSync } from "react-dom";
import { isLatexDraft } from "../../shared/build-plan.ts";
import { getSignInMethod, getToken } from "../../shared/github-auth.ts";
import {
  compareUrl,
  discoverGithubContext,
  ensurePullRequest,
  findPullRequest,
  PULL_REQUEST_BODY,
  pullRequestTitle,
  saveScenarioToRepo,
} from "../../shared/github-contrib.ts";
import { gitBlobSha } from "../../shared/local-drafts.ts";
import { mustBeBuilt } from "../../shared/submit-gates.ts";
import { uploadsSignature } from "../../shared/unsaved.ts";
import { syncCategoryControl } from "../modules/category.ts";
import { isDirty, markClean } from "../modules/dirty.ts";
import { requireEditor } from "../modules/editor-api.ts";
import { githubSaveState } from "../modules/github-save-state.ts";
import { clearUploads, setBaseSha } from "../modules/local-store.ts";
import { celebratePullRequest } from "../modules/scenario-sent.ts";
import { setStatus } from "../modules/status.ts";
import { askToSubmit, currentSubmitBlockers, isForeign } from "../modules/submit.ts";
import { offerSubmitReminder } from "../modules/submit-reminder.ts";
import { store } from "../store.ts";
import { getGithubContext, githubFailure, setGithubContext } from "./context.ts";

/**
 * Silent background check for a branch that already has an open pull request
 * (typically a resumed draft, after a page refresh): swaps "Open PR" for the
 * "View PR" link without the member having to click anything. Never creates
 * a PR itself; a failure just leaves "Open PR" showing.
 */
export async function checkExistingPullRequest(): Promise<void> {
  const target = githubSaveState.lastSaveTarget;
  const token = getToken();
  if (!target || !token) return;
  try {
    const pr = await findPullRequest(token, { owner: target.owner, branch: target.branch });
    if (!pr || githubSaveState.lastSaveTarget !== target) return; // superseded while this was in flight
    store.setState({ prUrl: pr.html_url, openPrVisible: false });
  } catch {
    /* best-effort: leave "Open PR" showing */
  }
}

/** Removes the return-from-GitHub recheck, when one is armed. */
let disarmRecheck: (() => void) | null = null;

/**
 * After the compare page opens: each time the document becomes visible again,
 * look for the pull request the user may have opened there. Stops once one is
 * found, on sign-out, or when the save target is no longer the armed branch.
 */
function armRecheck(armed: SaveTarget): void {
  disarmRecheck?.();
  const stop = (): void => {
    document.removeEventListener("visibilitychange", onVisible);
    if (disarmRecheck === stop) disarmRecheck = null;
  };
  const onVisible = (): void => {
    if (document.visibilityState !== "visible") return;
    const current = githubSaveState.lastSaveTarget;
    if (!getToken() || !current || current.owner !== armed.owner || current.branch !== armed.branch) {
      stop();
      return;
    }
    void checkExistingPullRequest().then(() => {
      const { prUrl } = store.getState();
      if (prUrl === null) return;
      // Only the first check to find it says so, and only over its own scenario.
      const first = disarmRecheck === stop && githubSaveState.lastSaveTarget?.branch === armed.branch;
      stop();
      if (first) celebratePullRequest(prUrl);
    });
  };
  disarmRecheck = stop;
  document.addEventListener("visibilitychange", onVisible);
}

/** Drops the return-from-GitHub recheck, when one is armed. */
export function stopPullRequestRecheck(): void {
  disarmRecheck?.();
}

/** After a contributor's save: suggests a pull request, unless GitHub already has one for the branch. */
async function remindToSubmit(saved: SaveTarget): Promise<void> {
  if (saved.isMember) return;
  if (store.getState().prUrl === null) await checkExistingPullRequest();
  offerSubmitReminder(saved);
}

/** Save: pushes the open scenario to its branch. Opening a PR is a separate action, below. */
export async function saveToGithub(): Promise<void> {
  const sourcePath = store.getState().chosenPath;
  if (!sourcePath) return;
  const token = getToken();
  if (!token) return;
  if (githubSaveState.lastSaveTarget && !isDirty()) {
    setStatus("Saved.", { tone: "ok" });
    return;
  }
  // A save in flight took its path already: the category must not move under
  // it, and neither Save nor the select may stay live until the click returns.
  flushSync(() => {
    githubSaveState.saving = true;
  });
  syncCategoryControl();
  setStatus("Saving…", { spinning: true });
  // Opening another scenario, or signing out, replaces this set. The save then
  // still lands on its branch, but the open scenario is not the saved one.
  const uploadsAtStart = githubSaveState.committedUploads;
  const superseded = (): boolean => githubSaveState.committedUploads !== uploadsAtStart;
  try {
    let context = getGithubContext();
    if (!context) {
      context = await discoverGithubContext(token);
      if (superseded()) return;
      setGithubContext(context);
    }
    const savedText = requireEditor().getText();
    const { uploadedFiles, chosenTitle } = store.getState();
    const savedUploads = uploadsSignature(uploadedFiles);
    const savedPaths = new Set(uploadedFiles.keys());
    const saved = await saveScenarioToRepo(token, {
      scenarioName: chosenTitle,
      sourcePath,
      sourceText: savedText,
      uploadedFiles,
      removedUploads: [...githubSaveState.committedUploads],
      context,
      branch: githubSaveState.lastSaveTarget?.branch,
      mode: githubSaveState.edit ? "edit" : "new",
      startOver: githubSaveState.edit?.startOver ?? false,
    });
    if (superseded()) return;
    // The reset happened with this save; from here on the branch is built upon.
    if (githubSaveState.edit) githubSaveState.edit.startOver = false;
    githubSaveState.lastSaveTarget = saved;
    syncCategoryControl();
    githubSaveState.committedUploads = savedPaths;
    markClean(savedText, savedUploads);
    // The staged uploads are committed now, same as the branch's own: no
    // local opinion is left to offer on a later reload. The text draft
    // stays, unaffected by a save (unchanged non-goal).
    await clearUploads(sourcePath);
    // The local copy now matches what the branch holds.
    try {
      await setBaseSha(sourcePath, await gitBlobSha(savedText));
    } catch {
      /* the save landed; a missing baseline only leaves the entry reading "unsaved" */
    }
    store.setState(({ prUrl }) => ({ openPrVisible: prUrl === null }));
    setStatus(`Saved to ${saved.owner}/${saved.repo}@${saved.branch}.`, { tone: "ok" });
    void remindToSubmit(saved);
  } catch (error) {
    setStatus(githubFailure(error, "Save failed"), { tone: "bad" });
  } finally {
    githubSaveState.saving = false;
    syncCategoryControl();
  }
}

/** Open PR. ensurePullRequest is idempotent: it returns the existing PR for this branch instead of opening a second one. */
export async function openPullRequest(): Promise<void> {
  const target = githubSaveState.lastSaveTarget;
  if (!target) return;
  const token = getToken();
  if (!token) return;
  const mode = githubSaveState.edit ? "edit" : "new";
  const gated = mustBeBuilt({ mode, latex: isLatexDraft(store.getState().chosenPath) });
  // One that is not in English gets the dialog whatever the mode, and the dialog lets it no further.
  if ((isForeign() || (gated && currentSubmitBlockers().length > 0)) && !(await askToSubmit())) return;
  if (getSignInMethod() === "token") {
    // Straight from the click: no await since the dialog, so the popup keeps
    // its user activation. "noopener" makes window.open return null, so a
    // null result says nothing about a blocked popup.
    const base = getGithubContext()?.base;
    if (!base) {
      setStatus("GitHub is still loading. Try again in a moment.", { tone: "bad" });
      return;
    }
    const url = compareUrl({
      base,
      owner: target.owner,
      branch: target.branch,
      title: pullRequestTitle(mode, store.getState().chosenTitle),
      body: PULL_REQUEST_BODY,
    });
    window.open(url, "_blank", "noopener");
    setStatus("Finish the pull request on GitHub.");
    armRecheck(target);
    return;
  }
  store.setState({ openingPr: true });
  setStatus("Opening PR…", { spinning: true });
  try {
    const pr = await ensurePullRequest(token, {
      ...target,
      scenarioName: store.getState().chosenTitle,
      mode,
    });
    store.setState({ prUrl: pr.html_url, openPrVisible: false });
    setStatus(`PR open at ${pr.html_url}.`, { tone: "ok" });
    celebratePullRequest(pr.html_url);
  } catch (error) {
    setStatus(githubFailure(error, "Could not open the PR"), { tone: "bad" });
  } finally {
    store.setState({ openingPr: false });
  }
}
