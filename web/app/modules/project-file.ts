import bookArt from "virtual:art";
import { readProject } from "../../shared/project-file.ts";
import { store } from "../store.ts";
import { confirmReplaceDraft } from "./recovery.ts";
import { commitGeneratedEntry, newScenarioPath } from "./workspace.ts";

const MAX_BYTES = 100 * 1024 * 1024;

let opening = false;

/**
 * Opens a downloaded project .zip as a local draft. A failure is told in
 * `projectError`, and the welcome screen stays. A call made while another
 * runs does nothing.
 */
export async function openProjectFile(file: File): Promise<void> {
  if (opening) return;
  opening = true;
  store.setState({ projectError: null });
  try {
    if (file.size > MAX_BYTES) throw new Error("This file is over 100 MB, too large for a project file.");
    const { name, category, source, uploads } = await readProject(new Uint8Array(await file.arrayBuffer()), bookArt);
    if (!(await confirmReplaceDraft(newScenarioPath(name, category), name, source, uploads))) return;
    await commitGeneratedEntry(name, category, source, uploads);
  } catch (error) {
    store.setState({ projectError: error instanceof Error ? error.message : String(error) });
  } finally {
    opening = false;
  }
}

/** Opens what was dropped on the welcome screen: one project .zip, and nothing else. */
export function openDroppedProject(files: File[]): void {
  if (files.length === 1 && files[0].name.toLowerCase().endsWith(".zip")) void openProjectFile(files[0]);
  else if (!opening) store.setState({ projectError: "Drop one project .zip file." });
}
