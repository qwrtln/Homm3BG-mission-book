import type { Terrain } from "../../../shared/scenario-text/index.ts";
import {
  KIND_TERRAINS,
  type StepperUnit,
  type TerrainTexts,
  type TileKey,
  terrainText,
  withTerrain,
} from "../../../shared/wizard-fields.ts";
import { Group } from "./Group.tsx";
import { Stepper } from "./Stepper.tsx";

const TERRAIN_LABELS: Record<Terrain, string> = { sea: "Sea", subterranean: "Subterranean" };

export interface TerrainCountsProps {
  /** The id of the count's field, which these ids start with. */
  id: string;
  kind: TileKey;
  /** The kind's name, for the steppers' accessible names. */
  label: string;
  /** How many Map Tiles the count asks for, in its unit. */
  total: number;
  /** The most the count goes up to. */
  max: number;
  unit?: StepperUnit;
  typed: TerrainTexts | undefined;
  /** Gets the count's new text too when the terrains raise it. */
  onChange: (typed: TerrainTexts, count?: string) => void;
}

/** Under a count of Map Tiles: how many of them are Sea and Subterranean ones, for a kind that has those. */
export function TerrainCounts({ id, kind, label, total, max, unit = "", typed = {}, onChange }: TerrainCountsProps) {
  if (!KIND_TERRAINS[kind].length) return null;
  const change = (terrain: Terrain, text: string) => {
    const changed = withTerrain(typed, terrain, text, { total, max, unit });
    if (changed) onChange(changed.typed, changed.count);
  };
  return (
    <Group className="wizard-terrains" aria-label={`${label}: of which`}>
      {KIND_TERRAINS[kind].map((terrain) => (
        <div key={terrain} className="wizard-terrain">
          <label htmlFor={`${id}-${terrain}`}>of which {TERRAIN_LABELS[terrain]}</label>
          <Stepper
            label={`${TERRAIN_LABELS[terrain]} ${label} Map Tiles`}
            min={0}
            max={max}
            unit={unit}
            type="text"
            inputMode={unit === "" ? "numeric" : undefined}
            id={`${id}-${terrain}`}
            maxLength={2}
            placeholder="0"
            autoComplete="off"
            spellCheck={false}
            value={terrainText(typed, terrain, total, unit)}
            onChange={(text) => change(terrain, text)}
          />
        </div>
      ))}
    </Group>
  );
}
