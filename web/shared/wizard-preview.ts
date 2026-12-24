// The start wizard's PDF preview: what it builds under, and how long it waits
// before a rebuild. Free of the DOM, so Node can test it.

import { AUTO_BUILD_DELAY_MS } from "./auto-build.ts";
import { SCENARIO_TEXT } from "./scenario-text/index.ts";
import type { WizardFields } from "./wizard-fields.ts";

/**
 * Where every preview is built, whatever the name and category: a fixed path
 * keeps the change marks and the compiler's cache while the name is typed.
 */
export const PREVIEW_PATH = "draft-scenarios/clash/wizard_preview.typ";

/** The wait after a pick, in ms: long enough to join the changes one click makes. */
export const PICK_DELAY_MS = 30;

const TEXT_FIELDS = ["name", "author", "lore", "units", "victory", "defeat", "eventTexts", "rules"] as const;

const CHIPS: readonly string[] = Object.values(SCENARIO_TEXT).flatMap((text) => [
  ...text.eventChips,
  ...text.ruleChips,
]);

/** Whether a text went from `before` to `after` by typing: a chip puts its whole text in at once, on a click. */
function typed(before: string, after: string): boolean {
  if (before === after) return false;
  return !CHIPS.some((chip) => after.endsWith(chip) && after.length - before.length >= chip.length);
}

/** A text field's texts by key: a plain field has one. */
function texts(value: string | readonly string[] | Readonly<Record<number, string>>): Record<string, string> {
  return typeof value === "string" ? { "": value } : Object.fromEntries(Object.entries(value));
}

/**
 * How long to wait before building a change to the wizard's fields: the typing
 * pause when a text was typed, else the short wait of a pick. A text that only
 * went away, with its Round, is a pick.
 */
export function previewDelay(previous: WizardFields, current: WizardFields): number {
  const typing = TEXT_FIELDS.some((field) => {
    const before = texts(previous[field]);
    return Object.entries(texts(current[field])).some(([key, after]) => typed(before[key] ?? "", after));
  });
  return typing ? AUTO_BUILD_DELAY_MS : PICK_DELAY_MS;
}

/** What panelDelay reads of an upload panel; `preview` is new for every file. */
export interface PreviewPanel {
  header: { preview: string } | null;
  headerName: string;
  maps: readonly { preview: string; counts: readonly number[]; renameText: string | null; mapCode: string }[];
}

/** The files a panel holds and their ticked player counts: a change to either is a pick. */
function picks({ header, maps }: PreviewPanel): string {
  return JSON.stringify([header?.preview, maps.map(({ preview, counts }) => [preview, counts])]);
}

/** previewDelay for the wizard's upload panel: its rename boxes and save strings are typed into. */
export function panelDelay(previous: PreviewPanel, current: PreviewPanel): number {
  if (picks(previous) !== picks(current)) return PICK_DELAY_MS;
  const typing =
    previous.headerName !== current.headerName ||
    current.maps.some((map, i) => {
      const before = previous.maps[i];
      // A rename box takes its text on focus, which is not typing.
      const renamed = before.renameText !== null && map.renameText !== null && before.renameText !== map.renameText;
      return renamed || before.mapCode !== map.mapCode;
    });
  return typing ? AUTO_BUILD_DELAY_MS : PICK_DELAY_MS;
}
