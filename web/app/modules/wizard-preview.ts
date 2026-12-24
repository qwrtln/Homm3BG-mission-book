// The start wizard's PDF preview: while the wizard is open, the workspace's
// PDF pane holds a build of the answers so far, rebuilt as they change. A
// sibling of modules/auto-build.ts, whatever "Build as you type" says.

import { AUTO_BUILD_DELAY_MS, createPause } from "../../shared/auto-build.ts";
import type { Language } from "../../shared/languages.ts";
import { templatePath } from "../../shared/scenario-text/index.ts";
import { fillScenarioTemplate } from "../../shared/scenario-wizard.ts";
import { PICK_DELAY_MS, PREVIEW_PATH, panelDelay, previewDelay } from "../../shared/wizard-preview.ts";
import { clearPdf, showPdfLoading, showPdfMessage } from "../pdf/view.ts";
import { previewShown, type StoreState, store } from "../store.ts";
import {
  type BuildOptions,
  dropBuild,
  forgetPageText,
  needsBuild,
  type PreviewInputs,
  runBuild,
  setPreviewInputs,
} from "./build.ts";
import { fetchRepoText } from "./files.ts";
import { setStatus } from "./status.ts";
import { wizardFiles } from "./upload-panel.ts";
import { previewAnswers } from "./wizard.ts";

const STARTING = "Starting the preview…";
const UNAVAILABLE = "The preview cannot start. Check your connection. Your next answer tries again.";

// One per scenario language, fetched when the preview first needs it, and kept.
// `fetching` holds those on their way.
const templates = new Map<Language, string>();
const fetching = new Map<Language, Promise<string>>();

/** What the preview builds; null until the language's template is there. */
function previewInputs(): PreviewInputs | null {
  const template = templates.get(store.getState().scenarioLanguage);
  if (template === undefined) return null;
  const text = fillScenarioTemplate(template, previewAnswers());
  return { path: PREVIEW_PATH, text, uploads: wizardFiles };
}

function fetchTemplate(language: Language): Promise<string> {
  let request = fetching.get(language);
  if (!request) {
    // A failed fetch is tried again.
    request = fetchRepoText(templatePath("wizard", language)).finally(() => fetching.delete(language));
    fetching.set(language, request);
  }
  return request;
}

/**
 * Builds the preview, fetching the language's template before it when there is
 * none. A language picked during the fetch has its own call, so this one stops.
 */
async function buildWithTemplate({ quiet = false }: BuildOptions = {}): Promise<void> {
  const language = store.getState().scenarioLanguage;
  const current = (): boolean => previewShown(store.getState()) && store.getState().scenarioLanguage === language;
  if (!templates.has(language)) {
    // At once, so the pane never slides in empty. Pages already there stay.
    if (!store.getState().lastPdf) showPdfLoading(STARTING);
    setStatus(STARTING, { spinning: true });
    try {
      templates.set(language, await fetchTemplate(language));
    } catch (error) {
      console.warn("The wizard's template could not be fetched:", error);
      if (!current()) return;
      if (!store.getState().lastPdf) showPdfMessage(UNAVAILABLE);
      setStatus("The preview cannot start.", { tone: "bad" });
      return;
    }
  } else if (!store.getState().lastPdf) {
    showPdfLoading(STARTING);
    setStatus(STARTING, { spinning: true });
  }
  if (current()) void runBuild({ quiet });
}

function buildIfChanged(): void {
  if (!previewShown(store.getState())) return;
  const language = store.getState().scenarioLanguage;
  if (!templates.has(language)) {
    if (!fetching.has(language)) void buildWithTemplate(); // the last fetch failed
    return;
  }
  if (needsBuild()) void runBuild({ quiet: true });
}

/** Takes the PDF pane for the preview, clearing whatever it held. */
function start(): void {
  dropBuild();
  if (store.getState().parked) store.setState({ previewTookPane: true });
  clearPdf();
  void buildWithTemplate();
}

/** Watches the store, and builds the preview while it shows. */
export function initWizardPreview(): void {
  setPreviewInputs(previewInputs);
  const typing = createPause(AUTO_BUILD_DELAY_MS, buildIfChanged);
  const pick = createPause(PICK_DELAY_MS, buildIfChanged);
  /** The state before the changes not yet timed; null when there are none. */
  let before: StoreState | null = null;

  // Timed once the event is over: one keystroke can write the store more than once.
  const time = (): void => {
    const previous = before;
    before = null;
    const current = store.getState();
    if (!previous || !previewShown(current)) return;
    const delay = Math.max(
      previewDelay(previous.wizard.fields, current.wizard.fields),
      panelDelay(previous.uploadPanels.wizard, current.uploadPanels.wizard),
    );
    if (delay === AUTO_BUILD_DELAY_MS) {
      typing.touch();
      return;
    }
    typing.cancel();
    pick.touch();
  };

  store.subscribe((current, previous) => {
    // A new run's first preview marks no changes against the last run's.
    if (previous.wizard.started && !current.wizard.started) forgetPageText(PREVIEW_PATH);
    // Nor does a change of language: every page differs.
    const relanguaged = current.scenarioLanguage !== previous.scenarioLanguage;
    if (relanguaged) forgetPageText(PREVIEW_PATH);
    const shown = previewShown(current);
    if (shown !== previewShown(previous)) {
      typing.cancel();
      pick.cancel();
      before = null;
      // On close the pages stay, as the pane slides out; whoever takes it next clears it.
      if (shown) start();
      else dropBuild();
      return;
    }
    if (shown && relanguaged) {
      typing.cancel();
      pick.cancel();
      before = null;
      // The build in flight is in the old language.
      dropBuild();
      // After the change is over: the wizard's Starting Units follow it first.
      queueMicrotask(() => void buildWithTemplate({ quiet: true }));
      return;
    }
    if (!shown || before) return;
    const { fields, furthest, answers } = current.wizard;
    if (
      fields !== previous.wizard.fields ||
      furthest !== previous.wizard.furthest ||
      answers !== previous.wizard.answers ||
      current.uploadPanels.wizard !== previous.uploadPanels.wizard
    ) {
      before = previous;
      queueMicrotask(time);
    }
  });
}
