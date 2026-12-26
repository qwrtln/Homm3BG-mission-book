import type { CSSProperties } from "react";
import { closeScenarioSent } from "../modules/scenario-sent.ts";
import { useAppStore } from "../store.ts";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";
import { Link } from "./ui/Link.tsx";
import { Glyph } from "./wizard/Glyph.tsx";

const TREASURE = ["gold", "valuables", "golden", "building_materials", "azure", "gold", "bronze"];

/** The falling glyphs: spread over the width, each with its own start, speed and turn. */
const FALLING = Array.from({ length: 21 }, (_, index) => ({
  id: index,
  name: TREASURE[index % TREASURE.length],
  style: {
    left: `${(index * 37) % 96}%`,
    animationDelay: `${((index * 13) % 21) * 60}ms`,
    animationDuration: `${1700 + ((index * 7) % 9) * 130}ms`,
    "--turn": `${((index * 53) % 9) * 60 - 240}deg`,
  } as CSSProperties,
}));

/** Follows a contributor's new pull request: thanks them, and says what comes next. */
export function ScenarioSentDialog() {
  const sent = useAppStore((s) => s.scenarioSent);

  return (
    <Dialog
      id="scenario-sent"
      labelledBy="scenario-sent-title"
      open={sent !== null}
      closeOnBackdrop
      onClose={closeScenarioSent}
    >
      <div className="treasure-rain" aria-hidden="true">
        {FALLING.map(({ id, name, style }) => (
          <span key={id} style={style}>
            <Glyph name={name} />
          </span>
        ))}
      </div>
      {sent?.page && <img className="sent-page" src={sent.page} alt="" />}
      <DialogTitle id="scenario-sent-title">Your scenario is on its way!</DialogTitle>
      <p className="mb-2">
        Thank you for sharing it. We will read it and reply{" "}
        <Link id="sent-pr" href={sent?.prUrl ?? ""} external>
          on GitHub
        </Link>
        . Once accepted, it goes into the Draft Scenarios for everyone to play.
      </p>
      <p>Had another idea? Keep editing: Save adds your changes to the same pull request.</p>
      <DialogActions>
        <Button id="sent-close" variant="primary" type="submit" value="close">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
