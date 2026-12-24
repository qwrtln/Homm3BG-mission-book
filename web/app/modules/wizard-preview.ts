// The start wizard's PDF preview: while the wizard is open, the workspace's
// PDF pane holds a build of the answers so far, rebuilt as they change. A
// sibling of modules/auto-build.ts, whatever "Build as you type" says.

import { AUTO_BUILD_DELAY_MS, createPause } from "../../shared/auto-build.ts";
import { fillScenarioTemplate, WIZARD_TEMPLATE_PATH } from "../../shared/scenario-wizard.ts";
import { PICK_DELAY_MS, PREVIEW_PATH, panelDelay, previewDelay } from "../../shared/wizard-preview.ts";
import { clearPdf, showPdfLoading, showPdfMessage } from "../pdf/view.ts";
import { previewShown, type StoreState, store } from "../store.ts";
import { dropBuild, forgetPageText, needsBuild, type PreviewInputs, runBuild, setPreviewInputs } from "./build.ts";
import { fetchRepoText } from "./files.ts";
import { setStatus } from "./status.ts";
import { wizardFiles } from "./upload-panel.ts";
import { previewAnswers } from "./wizard.ts";

const STARTING = "Starting the preview…";
const UNAVAILABLE = "The preview cannot start. Check your connection. Your next answer tries again.";

// Fetched when the preview first shows, and kept. `fetching` is set while it is on its way.
let template: string | null = null;
let fetching: Promise<string> | null = null;

/** What the preview builds; null until the template is there. */
function previewInputs(): PreviewInputs | null {
  if (template === null) return null;
  const text = fillScenarioTemplate(template, previewAnswers());
  return { path: PREVIEW_PATH, text, uploads: wizardFiles };
}

/** Builds the first preview, fetching the template before it when there is none. */
async function buildFirst(): Promise<void> {
  // At once, so the pane never slides in empty.
  showPdfLoading(STARTING);
  setStatus(STARTING, { spinning: true });
  if (template === null) {
    fetching ??= fetchRepoText(WIZARD_TEMPLATE_PATH).finally(() => {
      fetching = null; // a failed fetch is tried again
    });
    try {
      template = await fetching;
    } catch (error) {
      console.warn("The wizard's template could not be fetched:", error);
      if (!previewShown(store.getState())) return;
      showPdfMessage(UNAVAILABLE);
      setStatus("The preview cannot start.", { tone: "bad" });
      return;
    }
  }
  if (previewShown(store.getState())) void runBuild();
}

function buildIfChanged(): void {
  if (!previewShown(store.getState())) return;
  if (template === null) {
    if (!fetching) void buildFirst(); // the last fetch failed
    return;
  }
  if (needsBuild()) void runBuild({ quiet: true });
}

/** Takes the PDF pane for the preview, clearing whatever it held. */
function start(): void {
  dropBuild();
  if (store.getState().parked) store.setState({ previewTookPane: true });
  clearPdf();
  void buildFirst();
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
