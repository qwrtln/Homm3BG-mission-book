import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { openCreate } from "../../modules/picker.ts";
import { openDroppedProject } from "../../modules/project-file.ts";
import { useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { Disclosure } from "../ui/Disclosure.tsx";
import { Link } from "../ui/Link.tsx";
import { useFileDrops } from "../uploads/useFileDrops.ts";
import { StartChoice } from "../wizard/StartChoice.tsx";
import { headOffset, STACKED, Wizard } from "../wizard/Wizard.tsx";
import { EditBranchPrompt } from "./EditBranchPrompt.tsx";
import { LanguageChoice } from "./LanguageChoice.tsx";
import { OpenProject } from "./OpenProject.tsx";
import { PickerMain } from "./PickerMain.tsx";
import { ResumeDrafts } from "./ResumeDrafts.tsx";

/**
 * Scrolls the wizard's head to the top of the screen, in step with the 250 ms
 * the preview takes to grow, or at once for reduced motion. The way there gets
 * longer as the screen shrinks, so each frame measures it anew.
 *
 * @returns stops the movement
 */
function raiseWizard(scroller: HTMLElement): (() => void) | undefined {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scroller.scrollTop += headOffset(scroller);
    return;
  }
  const from = scroller.scrollTop;
  let start: number | null = null;
  let frame = 0;
  const step = (now: number) => {
    start ??= now;
    const t = Math.min((now - start) / 250, 1);
    const to = scroller.scrollTop + headOffset(scroller);
    scroller.scrollTop = from + (to - from) * (1 - (1 - t) ** 2);
    // A few frames more, for a pane that ends its movement late.
    if (now - start < 350) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  // A reader who scrolls takes over.
  const stop = () => cancelAnimationFrame(frame);
  scroller.addEventListener("wheel", stop, { passive: true });
  scroller.addEventListener("touchstart", stop, { passive: true });
  return () => {
    stop();
    scroller.removeEventListener("wheel", stop);
    scroller.removeEventListener("touchstart", stop);
  };
}

/**
 * The welcome screen: what the builder is, the resume list, the picker or the
 * wizard, and the edit-branch question. It hides while the workspace shows,
 * fades out as the workspace comes in, and gives the wizard its room.
 */
export function Welcome() {
  const workspaceShown = useAppStore((s) => s.workspaceShown);
  const leaving = useAppStore((s) => s.welcomeLeaving);
  const wizardOpen = useAppStore((s) => s.wizard.open);
  // Past the first step the wizard has the screen to itself: the start is chosen.
  const wizardUnderWay = useAppStore((s) => s.wizard.open && s.wizard.current > 0);
  const resumeVisible = useAppStore((s) => s.resume.visible);
  const createOpen = useAppStore((s) => s.createOpen);
  const opening = useAppStore((s) => (s.opening?.slow ? `Opening ${s.opening.label}…` : ""));
  // The intro follows the resume list until the author toggles it; then their choice wins.
  const [introChoice, setIntroChoice] = useState<boolean | null>(null);
  const introOpen = introChoice ?? !resumeVisible;
  const createHidden = resumeVisible && !createOpen;
  // The start card stays where it was clicked while the wizard's PDF preview
  // comes or goes: the text above it wraps anew, and the header's height changes.
  // Where the preview stacks, it would cover the wizard: there the opening
  // scrolls the wizard's head to the top, along with the pane's movement.
  const screen = useRef<HTMLElement>(null);
  const clicked = useRef<{ card: Element; top: number } | null>(null);
  useLayoutEffect(() => {
    const held = clicked.current;
    const scroller = screen.current;
    if (!scroller) return;
    scroller.style.paddingTop = "";
    if (wizardOpen && matchMedia(STACKED).matches) return raiseWizard(scroller);
    if (!held) return;
    const padding = parseFloat(getComputedStyle(scroller).paddingTop);
    let added = 0;
    const hold = () => {
      // Past the wizard's first step the card is off the screen, with no place to hold.
      if (!held.card.getClientRects().length) return;
      const off = held.card.getBoundingClientRect().top - held.top;
      const before = scroller.scrollTop;
      scroller.scrollTop += off;
      // Nothing left to scroll back: make up the rest above the text.
      added = Math.max(0, added - (off - (scroller.scrollTop - before)));
      scroller.style.paddingTop = added ? `${padding + added}px` : "";
    };
    hold();
    const observer = new ResizeObserver(hold);
    observer.observe(scroller);
    // Past the 250 ms of the movement, the reader's scrolling is their own.
    const release = () => observer.disconnect();
    const done = window.setTimeout(release, 400);
    scroller.addEventListener("wheel", release, { passive: true });
    scroller.addEventListener("touchstart", release, { passive: true });
    return () => {
      release();
      clearTimeout(done);
      scroller.removeEventListener("wheel", release);
      scroller.removeEventListener("touchstart", release);
    };
  }, [wizardOpen]);
  // The room made above the text belongs to the start card, which has gone.
  useLayoutEffect(() => {
    if (wizardUnderWay && screen.current) screen.current.style.paddingTop = "";
  }, [wizardUnderWay]);
  const drops = useFileDrops(openDroppedProject);
  const className = [
    "welcome",
    leaving && "leaving",
    wizardOpen && "wizard-open",
    wizardUnderWay && "wizard-under-way",
    // Inward, as the screen's own edges would cut an outline drawn around it.
    !wizardOpen && drops.over && "drop-target -outline-offset-8",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      ref={screen}
      className={className}
      id="welcome"
      hidden={workspaceShown}
      // The wizard's panes take image drops of their own.
      {...(wizardOpen ? {} : drops.handlers)}
    >
      <div className="welcome-inner">
        <Disclosure
          className="welcome-intro"
          open={introOpen}
          onToggle={(open) => {
            if (open !== introOpen) setIntroChoice(open);
          }}
          summary={<h2 className="text-title">Welcome to the Scenario Builder</h2>}
        >
          <p>
            Want to build a nicely styled PDF scenario for the Heroes of Might &amp; Magic III board game? You've come
            to the right place. You can do it right here, in your web browser, without installing any software.
          </p>
          <p>
            Every scenario you build here is styled after the{" "}
            <Link
              external
              href="https://github.com/qwrtln/Homm3BG-mission-book#heroes-of-might--magic-iii-the-board-gamefan-made-mission-book"
            >
              Fan-Made Mission Book
            </Link>
            , a community collection of scenarios for the game. If you're new here, we highly recommend checking it out
            first.
          </p>
        </Disclosure>
        <div className="welcome-top">
          <ResumeDrafts />
        </div>
        <Button
          variant="primary"
          id="new-project"
          hidden={!createHidden}
          onClick={() => {
            // Render the section first: a hidden heading cannot take focus.
            flushSync(() => openCreate());
            document.getElementById("new-heading")?.focus();
          }}
        >
          New project
        </Button>
        <div className="welcome-picker" id="welcome-picker" hidden={createHidden}>
          <h2 id="new-heading" tabIndex={-1} className="text-title">
            New project
          </h2>
          <div
            id="welcome-start"
            onClickCapture={(event) => {
              const card = (event.target as Element).closest("button");
              if (!card) return;
              clicked.current = { card, top: card.getBoundingClientRect().top };
              // The click's own render has run by then.
              setTimeout(() => {
                clicked.current = null;
              });
            }}
          >
            <StartChoice />
          </div>
          <LanguageChoice />
          <div id="welcome-pick">
            <PickerMain />
          </div>
          <div id="welcome-wizard">
            <Wizard />
          </div>
        </div>
        <EditBranchPrompt />
        <OpenProject />
        <p className="sr-only" id="opening-status" aria-live="polite">
          {opening}
        </p>
      </div>
    </section>
  );
}
