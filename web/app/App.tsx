import { useEffect, useRef, useState } from "react";
import { AboutDialog } from "./components/AboutDialog.tsx";
import { ArtDialog } from "./components/ArtDialog.tsx";
import { ConfirmDialog } from "./components/ConfirmDialog.tsx";
import { DownloadCalloutDialog } from "./components/DownloadCalloutDialog.tsx";
import { FeedbackDialog } from "./components/FeedbackDialog.tsx";
import { HeaderPictureDialog } from "./components/HeaderPictureDialog.tsx";
import { HelpDialog } from "./components/HelpDialog.tsx";
import { Header } from "./components/header/Header.tsx";
import { LatexNoticeDialog } from "./components/LatexNoticeDialog.tsx";
import { MapEditorDialog } from "./components/MapEditorDialog.tsx";
import { PhrasebookDialog } from "./components/PhrasebookDialog.tsx";
import { ScenarioSentDialog } from "./components/ScenarioSentDialog.tsx";
import { SignInDialog } from "./components/SignInDialog.tsx";
import { SubmitReminderDialog } from "./components/SubmitReminderDialog.tsx";
import { Toaster } from "./components/Toaster.tsx";
import { TokenDialog } from "./components/TokenDialog.tsx";
import { UploadDialog } from "./components/uploads/UploadDialog.tsx";
import { RouteLoading } from "./components/welcome/RouteLoading.tsx";
import { Welcome } from "./components/welcome/Welcome.tsx";
import { SubmitDialog } from "./components/workspace/SubmitDialog.tsx";
import { Workspace } from "./components/workspace/Workspace.tsx";
import { previewShown, useAppStore } from "./store.ts";

/**
 * The workspace's slot: hidden behind the welcome screen unless the wizard's
 * preview shows its PDF pane there. It replays its entrance animation each time
 * it shows as the workspace.
 */
function WorkspaceSlot() {
  const shown = useAppStore((s) => s.workspaceShown);
  const preview = useAppStore(previewShown);
  const entrance = useAppStore((s) => s.workspaceEntrance);
  const hidden = !shown && !preview;
  // A closing preview slides out, and only a preview does: leaving the workspace
  // for the welcome screen does not. The slot then stays laid out, off screen and
  // invisible, as not every browser can hold back `display: none` for the exit.
  const [previewWasLast, setPreviewWasLast] = useState(false);
  if (!hidden && previewWasLast !== preview) setPreviewWasLast(preview);
  const leaving = hidden && previewWasLast;
  const className = preview ? "previewing" : leaving ? "preview-out" : undefined;
  const slot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = slot.current;
    if (!element || entrance === 0) return;
    element.classList.remove("entering");
    void element.offsetWidth; // force reflow, so repeat visits replay the animation
    element.classList.add("entering");
  }, [entrance]);

  return (
    <div id="workspace" ref={slot} className={className} hidden={hidden && !leaving} inert={leaving}>
      <Workspace />
    </div>
  );
}

/** The whole page: the header, the welcome screen or the workspace under it, and the dialogs. */
export function App() {
  return (
    <>
      <header id="header">
        <Header />
      </header>
      <div className="content">
        <RouteLoading />
        <Welcome />
        <WorkspaceSlot />
      </div>
      <div id="overlays">
        <AboutDialog />
        <HelpDialog />
        <PhrasebookDialog />
        <HeaderPictureDialog />
        <FeedbackDialog />
        <DownloadCalloutDialog />
        <UploadDialog />
        <ArtDialog />
        <MapEditorDialog />
        <ConfirmDialog />
        <LatexNoticeDialog />
        <SubmitDialog />
        <SubmitReminderDialog />
        <ScenarioSentDialog />
        <SignInDialog />
        <TokenDialog />
        <Toaster />
      </div>
    </>
  );
}
