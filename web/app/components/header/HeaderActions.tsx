import { isLatexDraft } from "../../../shared/build-plan.ts";
import { downloadPdf, downloadPng, downloadProject, downloadSource, toggleBuild } from "../../modules/build.ts";
import { registerBuildButton } from "../../modules/build-button.ts";
import { LATEX_DRAFT_NOTICE } from "../../modules/dom.ts";
import { openUploadDialog } from "../../modules/uploads.ts";
import { useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { MenuItem, MenuList } from "../ui/Menu.tsx";
import { useMenu } from "../ui/useMenu.ts";
import { DownloadIcon, ImageIcon, PlayIcon, StopIcon } from "./icons.tsx";
import { LABEL, NARROW, PHONE_HIDDEN, SEGMENT } from "./narrow.ts";

/**
 * Build, which turns into Stop while a build runs. With "Build as you type" on
 * there is nothing to press: it is greyed out until a build is long enough to stop.
 */
function BuildButton() {
  const building = useAppStore((s) => s.building);
  const autoBuild = useAppStore((s) => s.autoBuild);
  const latex = useAppStore((s) => isLatexDraft(s.chosenPath));
  const disabled = useAppStore((s) => s.buildDisabled);
  const idleTitle = useAppStore((s) => s.buildIdleTitle);
  const minWidth = useAppStore((s) => s.buildMinWidth);

  return (
    <Button
      ref={registerBuildButton}
      id="build"
      variant={building ? "stop" : "primary"}
      size="compact"
      iconed
      className={`rounded-r-none ${SEGMENT} ${NARROW} ${building ? "stop" : ""}`}
      disabled={disabled || latex || (autoBuild && !building)}
      title={
        latex
          ? LATEX_DRAFT_NOTICE
          : building
            ? "Stop the build"
            : autoBuild
              ? "The PDF rebuilds as you type"
              : idleTitle
      }
      style={minWidth === null ? undefined : { minWidth }}
      onClick={toggleBuild}
    >
      {building ? <StopIcon className="stop-icon" /> : <PlayIcon className="build-icon" />}
      <span id="build-label" className={LABEL}>
        {building ? "Stop" : "Build PDF"}
      </span>
    </Button>
  );
}

/** Download, with its menu of formats. It goes icon-only first, below 1024px. */
function DownloadMenu() {
  const latex = useAppStore((s) => isLatexDraft(s.chosenPath));
  const closed = useAppStore((s) => s.chosenPath === null);
  const noPdf = useAppStore((s) => s.downloadDisabled);
  // While held, the editor still has the previous scenario's text.
  const held = useAppStore((s) => s.categoryHold);
  const menu = useMenu();

  return (
    <span className="relative -ml-px inline-flex items-stretch">
      <Button
        id="download"
        variant="withIcon"
        size="compact"
        className={`rounded-l-none ${SEGMENT} max-[1023px]:px-2`}
        disabled={closed}
        aria-haspopup="menu"
        aria-controls="download-menu"
        {...menu.toggleProps}
      >
        <DownloadIcon />
        <span className="label max-[1023px]:sr-only">Download</span>
      </Button>
      <MenuList id="download-menu" label="Download" open={menu.open} {...menu.menuProps}>
        {latex ? (
          <MenuItem id="download-source" onClick={downloadSource}>
            LaTeX source
          </MenuItem>
        ) : (
          <>
            <MenuItem id="download-pdf" disabled={noPdf} onClick={downloadPdf}>
              PDF
            </MenuItem>
            <MenuItem id="download-png" disabled={noPdf} onClick={downloadPng}>
              PNG
            </MenuItem>
            <MenuItem id="download-project" disabled={held} onClick={downloadProject}>
              Project (.zip)
            </MenuItem>
          </>
        )}
      </MenuList>
    </span>
  );
}

/**
 * Build and Download as one group, then Maps & images. Shown once a
 * scenario's workspace is up; before that the group stays in the page,
 * hidden, with Build and Download disabled. At phone width Maps & images
 * moves into the overflow menu.
 */
export function HeaderActions() {
  const visible = useAppStore((s) => s.actionsVisible);

  return (
    <div id="header-actions" hidden={!visible} className={`items-center gap-3 ${visible ? "flex" : ""}`}>
      <span className="inline-flex items-stretch">
        <BuildButton />
        <DownloadMenu />
      </span>
      <Button
        id="upload-open"
        variant="withIcon"
        size="compact"
        className={`${NARROW} ${PHONE_HIDDEN}`}
        onClick={openUploadDialog}
      >
        <ImageIcon />
        <span className={LABEL}>Maps & images</span>
      </Button>
    </div>
  );
}
