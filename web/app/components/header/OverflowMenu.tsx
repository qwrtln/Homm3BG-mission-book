import { getSignInMethod } from "../../../shared/github-auth.ts";
import { discardLocalChanges } from "../../github/discard.ts";
import { openPullRequest } from "../../github/save.ts";
import { handleSignOut, handleSignOutAndRevoke } from "../../github/session.ts";
import { toggleAutoBuild } from "../../modules/auto-build.ts";
import { openPhrasebook, phrasebookOffered } from "../../modules/phrasebook.ts";
import { toggleTheme } from "../../modules/theme.ts";
import { openUploadDialog } from "../../modules/uploads.ts";
import { openDialog, useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { MenuItem, MenuList, MenuSeparator } from "../ui/Menu.tsx";
import { useMenu } from "../ui/useMenu.ts";
import {
  BookIcon,
  CheckIcon,
  CommentIcon,
  GitPullRequestIcon,
  ImageIcon,
  InfoIcon,
  KebabIcon,
  MoonIcon,
  QuestionIcon,
  SignOutIcon,
  SyncIcon,
  UndoIcon,
} from "./icons.tsx";
import { PHONE_ONLY } from "./narrow.ts";

/** The header's "More actions" menu: at phone width Upload images while a workspace is up and Open PR once saved, the theme toggle, Build as you type, Help, About, Send feedback, and Sign out once signed in (plus revoke, under a pasted token). */
export function OverflowMenu() {
  const dark = useAppStore((s) => s.theme === "dark");
  const autoBuild = useAppStore((s) => s.autoBuild);
  const signedIn = useAppStore((s) => s.signedIn);
  const actionsVisible = useAppStore((s) => s.actionsVisible);
  const canOpenPr = useAppStore((s) => s.signedIn && s.scenarioHeaderVisible && s.openPrVisible);
  const openingPr = useAppStore((s) => s.openingPr);
  const canDiscard = useAppStore((s) => s.scenarioHeaderVisible && s.signedIn && s.lastSaveTarget !== null && s.dirty);
  const canSearchPhrases = useAppStore(phrasebookOffered);
  const menu = useMenu();

  return (
    <div className="relative">
      <Button
        id="header-menu-toggle"
        variant="icon"
        size="compact"
        aria-haspopup="menu"
        aria-controls="header-menu"
        aria-label="More actions"
        title="More actions"
        {...menu.toggleProps}
      >
        <KebabIcon />
      </Button>
      <MenuList id="header-menu" label="More actions" open={menu.open} {...menu.menuProps}>
        {actionsVisible && (
          <MenuItem id="upload-open-menu" className={PHONE_ONLY} onClick={openUploadDialog}>
            <ImageIcon />
            Upload images
          </MenuItem>
        )}
        {canOpenPr && (
          <MenuItem
            id="github-open-pr-menu"
            className={PHONE_ONLY}
            disabled={openingPr}
            onClick={() => void openPullRequest()}
          >
            <GitPullRequestIcon />
            Open PR
          </MenuItem>
        )}
        {canSearchPhrases && (
          <MenuItem id="phrasebook-open" onClick={openPhrasebook}>
            <BookIcon />
            Phrasebook
          </MenuItem>
        )}
        <MenuItem id="theme-toggle" role="menuitemcheckbox" aria-checked={dark} onClick={toggleTheme}>
          <MoonIcon />
          Dark mode
          <CheckIcon className="menu-check invisible ml-auto group-aria-checked:visible" />
        </MenuItem>
        <MenuItem id="auto-build-toggle" role="menuitemcheckbox" aria-checked={autoBuild} onClick={toggleAutoBuild}>
          <SyncIcon />
          Build as you type
          <CheckIcon className="menu-check invisible ml-auto group-aria-checked:visible" />
        </MenuItem>
        <MenuItem id="help-open" onClick={() => openDialog("help")}>
          <QuestionIcon />
          Help
        </MenuItem>
        <MenuItem id="about-open" onClick={() => openDialog("about")}>
          <InfoIcon />
          About
        </MenuItem>
        <MenuItem id="feedback-open" onClick={() => openDialog("feedback")}>
          <CommentIcon />
          Send feedback
        </MenuItem>
        {signedIn && (
          <>
            {canDiscard && (
              <MenuItem id="discard-local" onClick={() => void discardLocalChanges()}>
                <UndoIcon />
                Discard local changes
              </MenuItem>
            )}
            <MenuSeparator id="header-menu-separator" />
            <MenuItem id="github-signout" onClick={() => void handleSignOut()}>
              <SignOutIcon />
              Sign out
            </MenuItem>
            {getSignInMethod() === "token" && (
              <MenuItem id="github-signout-revoke" onClick={() => void handleSignOutAndRevoke()}>
                <SignOutIcon />
                Sign out and revoke token
              </MenuItem>
            )}
          </>
        )}
      </MenuList>
    </div>
  );
}
