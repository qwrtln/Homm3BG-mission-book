// A draft scenario's row in the "Draft Scenarios" table of README.md, which
// .github/scripts/check-scenario-registration.py asks of every new scenario.

import { playerCountText } from "./scenario-check.ts";
import { categoryOfPath, scenarioTitle } from "./scenario-name.ts";

const BUILDS = "https://raw.githubusercontent.com/qwrtln/Homm3BG-mission-book-build-artifacts";

/** The categories in the order of draft-scenarios/drafts.typ, each with its icon in the README's legend. */
const ICONS: readonly (readonly [category: string, icon: string])[] = [
  ["coops", "🤝"],
  ["clash", "⚔️"],
  ["alliances", "🍻"],
  ["campaigns", "🗺️"],
];

/** The campaigns' rules have a row of their own, which stays below every scenario. */
const RULES_LINK = "/en-coop_campaign_rules-color/";

/** A title cell; the other cells have an alignment. */
const NAME_CELL = /<td>(.*)<\/td>/;

interface Row {
  from: number;
  to: number;
  text: string;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Where the Draft Scenarios table's rows start and end, or null without that table. */
function tableBody(readme: string): { from: number; to: number } | null {
  const heading = /^#### Draft Scenarios[ \t]*\r?$/m.exec(readme);
  if (!heading) return null;
  const start = heading.index + heading[0].length;
  const next = readme.slice(start).search(/^#{1,4} /m);
  const section = readme.slice(start, next < 0 ? readme.length : start + next);
  const open = /<tbody>[ \t]*\r?\n/.exec(section);
  const close = /^[ \t]*<\/tbody>/m.exec(section);
  if (!open || !close) return null;
  return { from: start + open.index + open[0].length, to: start + close.index };
}

function tableRows(readme: string, { from, to }: { from: number; to: number }): Row[] {
  return [...readme.slice(from, to).matchAll(/^[ \t]*<tr>[\s\S]*?<\/tr>[ \t]*\r?\n/gm)].map((match) => ({
    from: from + match.index,
    to: from + match.index + match[0].length,
    text: match[0],
  }));
}

/** The place in ICONS of a row's category; -1 for the header row. */
function rank(row: Row): number {
  const name = NAME_CELL.exec(row.text)?.[1] ?? "";
  return ICONS.findIndex(([, icon]) => name.startsWith(icon));
}

/** Where a new row of the category goes: after its last one, else before what follows it. */
function insertAt(rows: Row[], category: number, end: number): number {
  const scenarios = rows.filter((row) => !row.text.includes(RULES_LINK));
  const last = scenarios.filter((row) => rank(row) === category).pop();
  if (last) return last.to;
  const later = rows.find((row) => row.text.includes(RULES_LINK) || rank(row) > category);
  return later ? later.from : end;
}

function newRow(name: string, stem: string, eol: string): string {
  const link = (kind: string, file: string, label: string): string =>
    `            <td align="center"><a href="${BUILDS}/en-${stem}-${kind}/${file}.pdf">${label}</a></td>`;
  return [
    "        <tr>",
    `            <td>${name}</td>`,
    link("color", `${stem}_en`, "click"),
    link("mono", `${stem}_en_mono`, "<em>click</em>"),
    "        </tr>",
    "",
  ].join(eol);
}

/**
 * The README with a draft scenario's row added or brought up to date. The row
 * is the one linking the scenario's build, so there is never a second one. A
 * change of category also moves it.
 *
 * @param sourcePath "draft-scenarios/<category>/<file>.typ"
 * @param sourceText the scenario's source
 * @param fallbackTitle for a source with no readable title
 * @returns null when the row is already right, the path is no Typst draft, or
 *   the table cannot be found
 */
export function withReadmeRow(
  readme: string,
  sourcePath: string,
  sourceText: string,
  fallbackTitle: string,
): string | null {
  if (!sourcePath.startsWith("draft-scenarios/") || !sourcePath.endsWith(".typ")) return null;
  const category = ICONS.findIndex(([key]) => key === categoryOfPath(sourcePath));
  const body = tableBody(readme);
  if (category < 0 || !body) return null;

  const stem = sourcePath.slice(sourcePath.lastIndexOf("/") + 1, -".typ".length);
  const title = escapeHtml(scenarioTitle(sourceText) ?? fallbackTitle);
  const players = playerCountText(sourceText)?.replace(/\s*(?:-{1,2}|–)\s*(?=\d)/g, "-") ?? "-";
  const name = `${ICONS[category][1]} ${title} (${players})`;

  const rows = tableRows(readme, body);
  const old = rows.find((row) => row.text.includes(`/en-${stem}-color/`));
  if (old && rank(old) === category) {
    // Only the title cell: the rest of the row may have been edited by hand.
    const text = old.text.replace(NAME_CELL, () => `<td>${name}</td>`);
    return text === old.text ? null : readme.slice(0, old.from) + text + readme.slice(old.to);
  }

  const without = old ? readme.slice(0, old.from) + readme.slice(old.to) : readme;
  const left = tableBody(without);
  if (!left) return null;
  const at = insertAt(tableRows(without, left), category, left.to);
  const eol = readme.includes("\r\n") ? "\r\n" : "\n";
  return without.slice(0, at) + newRow(name, stem, eol) + without.slice(at);
}
