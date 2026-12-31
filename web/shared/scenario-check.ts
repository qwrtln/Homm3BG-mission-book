// Warnings about contradictions in a scenario's source, such as an event after
// the last Round. Precision beats recall: wording that is not understood is
// passed over in silence, so each pattern below matches a whole line or value.

import type { Finding } from "./finding.ts";
import { headerArgument, withoutComments } from "./typst-source.ts";

/** A line of the source without its comments, and the offset it starts at. */
interface Line {
  text: string;
  at: number;
}

/** A `==` section's title and the lines under it, subheadings included. */
interface Section {
  title: string;
  lines: Line[];
}

type Report = (rule: string, from: number, length: number, message: string) => void;

function splitLines(code: string): Line[] {
  let at = 0;
  return code.split("\n").map((text) => {
    const line = { text, at };
    at += text.length + 1;
    return line;
  });
}

function splitSections(lines: Line[]): Section[] {
  const sections: Section[] = [];
  for (const line of lines) {
    const heading = /^\s*==(?!=)\s+(.*)/.exec(line.text);
    if (heading) sections.push({ title: heading[1].trim().toLowerCase(), lines: [] });
    else sections.at(-1)?.lines.push(line);
  }
  return sections;
}

// "12 Rounds", "This Scenario plays out over 8-10 Rounds.", "Up to 11 or 15
// Rounds", "16 Rounds (15 on ...)", "8 Rounds, with up to 4 additional ... Rounds".
const LENGTH =
  /^(?:(?:this scenario )?(?:plays out over|is played over|played over|lasts) )?(?:(?:up to|a maximum of) )?(\d+(?: ?(?:-{1,2}|–|or) ?\d+)?) rounds(?: \((\d+) on [\w ]+\))?(?:, with up to (\d+) additional (?:[\w-]+ )?rounds(?: if needed)?)?\.?$/i;

/** The last Round the Scenario Length allows, or null when its wording is not understood. */
function lastRound(sections: Section[]): number | null {
  const section = sections.find(({ title }) => title === "scenario length");
  if (!section) return null;
  const text = section.lines
    .map((line) => line.text)
    .join(" ")
    .replace(/#v\([^()]*\)|#(?:next-column|colbreak|pagebreak)\([^()]*\)/g, " ")
    .replace(/~|\s+/g, " ")
    .trim();
  const length = LENGTH.exec(text);
  if (!length) return null;
  const base = [...length[1].matchAll(/\d+/g)].map(Number);
  return Math.max(...base, Number(length[2] ?? 0)) + Number(length[3] ?? 0);
}

/** A bold run that starts a line: its text and what follows it. */
const BOLD_LINE = /^(\s*)\*((?:\\.|[^*\\\n])+)\*(.*)$/;

const ORDINAL = String.raw`\d+(?:st|nd|rd|th)`;
const SEPARATOR = String.raw`(?:\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*)`;
const ROUND_HEADING = new RegExp(
  String.raw`^(?:(end|start|beginning) of (?:the )?)?(${ORDINAL}(?:${SEPARATOR}${ORDINAL})*|round \d+)` +
    String.raw`(?:(\s+and all (?:the )?following))?(?:(?<!round \d+)\s+(?:(?:resource|astrologers) )?rounds?)?\s*(\([^()]*\))?\s*:?$`,
  "i",
);

interface RoundHeading {
  rounds: number[];
  /** "end", "start" or "" */
  moment: string;
  /** false when a variant, a difficulty or a range that stays open qualifies it */
  plain: boolean;
}

function roundHeading(bold: string, rest: string): RoundHeading | null {
  const inner = bold
    .trim()
    .replace(/^#box\[(.*)\]$/, "$1")
    .replace(/~/g, " ");
  const match = ROUND_HEADING.exec(inner);
  if (!match || !/round/i.test(inner)) return null;
  const [, moment = "", list, following, qualifier] = match;
  return {
    rounds: [...list.matchAll(/\d+/g)].map(Number),
    moment: moment.toLowerCase(),
    plain: !following && !qualifier && rest.trim() === "",
  };
}

function checkEvents(sections: Section[], last: number | null, report: Report): void {
  for (const section of sections) {
    if (section.title !== "timed events") continue;
    const seen = new Set<string>();
    let previous = 0;
    // A subheading or another bold line, such as "For a 2-player Scenario:",
    // starts a new list in which the Rounds may come again.
    const restart = (): void => {
      seen.clear();
      previous = 0;
    };
    for (const line of section.lines) {
      if (/^\s*===/.test(line.text)) restart();
      const bold = BOLD_LINE.exec(line.text);
      if (!bold) continue;
      const heading = roundHeading(bold[2], bold[3]);
      if (!heading) {
        restart();
        continue;
      }
      const from = line.at + bold[1].length;
      const length = bold[2].length + 2;
      const latest = Math.max(...heading.rounds);
      if (last !== null && latest > last) {
        report(
          "event-after-end",
          from,
          length,
          `The Scenario ends after Round ${last}, so Round ${latest} never comes. Change the Round or the Scenario Length.`,
        );
      }
      if (!heading.plain) continue;
      const key = `${heading.moment} ${[...heading.rounds].sort((a, b) => a - b).join()}`;
      if (seen.has(key)) {
        report("duplicate-event", from, length, "This Round already has a heading. Put all its events under one.");
      } else if (heading.rounds[0] < previous) {
        report("event-order", from, length, `This comes after Round ${previous}. Put the Timed Events in Round order.`);
      }
      seen.add(key);
      previous = heading.rounds[0];
    }
  }
}

// "2", "2--6", "2 -- 4", "2 or 4", "1, 2 or 4", "2- and 4" (as in "2- and 4-player").
const ONE_COUNT = String.raw`\d+(?:\s*(?:-{1,2}|–)\s*\d+|-(?![-\w]))?`;
const COUNTS = String.raw`${ONE_COUNT}(?:(?:\s*,\s*|\s+or\s+|\s+and\s+|\s*&\s*)${ONE_COUNT})*`;

/** Every number a list of counts stands for, ranges filled in. */
function numbers(counts: string): number[] {
  return [...counts.matchAll(/(\d+)(?:\s*(?:-{1,2}|–)\s*(\d+))?/g)].flatMap(([, low, high]) => {
    const from = Number(low);
    const to = Math.min(Number(high ?? low), from + 20);
    return Array.from({ length: Math.max(to - from + 1, 0) }, (_, i) => from + i);
  });
}

interface PlayerCount {
  counts: number[];
  from: number;
  length: number;
}

function playerCount(lines: Line[]): PlayerCount | null {
  for (const line of lines) {
    const label = /^\s*\*Player Count:?\*:?\s*/i.exec(line.text);
    if (!label) continue;
    const value = line.text.slice(label[0].length);
    const list = new RegExp(`^${COUNTS}`).exec(value)?.[0];
    if (!list) return null;
    // What follows may name team shapes ("2vs2") but no further counts.
    const tail = value
      .slice(list.length)
      .replace(/\d+(?:vs?\d+)+/gi, "")
      .trim();
    const understood = /^(?:$|[.(]|P\b|players?\b|free-for-all|FFA\b)/i.test(tail);
    if (!understood || /\d|\bmore\b|\bsolo\b|\+/i.test(tail)) return null;
    return { counts: numbers(list), from: line.at + label[0].length, length: list.length };
  }
  return null;
}

/** The counts of the Player Count line as written, such as "2--4", or null when it is not understood. */
export function playerCountText(source: string): string | null {
  const code = withoutComments(source);
  const players = playerCount(splitLines(code));
  return players && code.slice(players.from, players.from + players.length);
}

// "For a 2-player Scenario:", "For 2-6 players:", "Additionally, for 4 players:".
const SETUP_HEADING = new RegExp(
  String.raw`^(additionally,\s+)?for\s+(?:an?\s+)?(${COUNTS})(?:-|\s*)players?(?:\s+(?:scenario|game))?\s*:?$`,
  "di",
);
// "5th and 9th Rounds (2-player Scenario only):"
const ONLY_HEADING = new RegExp(String.raw`\((${COUNTS})[- ]player (?:scenario|game)s?(?: only)?\)`, "di");

function checkPlayerCount(lines: Line[], sections: Section[], report: Report): void {
  const players = playerCount(lines);
  if (!players) return;
  const allowed = new Set(players.counts);
  const mapSetup = new Set(sections.filter(({ title }) => title === "map setup").flatMap((section) => section.lines));
  const covered = new Set<number>();
  let setups = 0;
  // Set when a list in Map Setup may hold for counts that no heading names.
  let open = false;
  for (const line of lines) {
    const inSetup = mapSetup.has(line);
    const bold = BOLD_LINE.exec(line.text);
    if (!bold) {
      if (inSetup && setups === 0 && /^\s*[-+]\s/.test(line.text)) open = true;
      continue;
    }
    const setup = SETUP_HEADING.exec(bold[2].trim());
    const match = setup ?? ONLY_HEADING.exec(bold[2]);
    if (!match) {
      if (inSetup && /^(?:for|otherwise|all other|in all other|additionally)\b/i.test(bold[2])) open = true;
      continue;
    }
    const group = setup ? 2 : 1;
    const counts = match[group];
    // The ends of a range are enough: "3-6" may stand for "3, 4 or 6".
    const named = [...counts.matchAll(/\d+/g)].map(Number);
    const unknown = named.find((count) => !allowed.has(count));
    if (unknown !== undefined) {
      const indent = setup ? bold[2].length - bold[2].trimStart().length : 0;
      const from = line.at + bold[1].length + 1 + indent + (match.indices?.[group]?.[0] ?? 0);
      report(
        "player-count-setup",
        from,
        counts.length,
        `Player Count does not include ${unknown}. Change this heading or the Player Count.`,
      );
    }
    if (!inSetup) continue;
    if (!setup || setup[1]) {
      open = true;
      continue;
    }
    setups++;
    for (const count of numbers(counts)) covered.add(count);
  }
  const missing = players.counts.filter((count) => !covered.has(count));
  if (setups > 1 && !open && missing.length > 0) {
    report(
      "player-count-setup",
      players.from,
      players.length,
      `Map Setup has no setup for ${missing.join(" or ")} ${missing.join() === "1" ? "player" : "players"}.`,
    );
  }
}

/** Clash and Coop scenarios of the book always say how to win and for how many players they are. */
function checkSections(source: string, code: string, report: Report): void {
  const type = headerArgument(source, "type")?.content ?? "";
  if (!/\b(?:clash|coop|cooperative)\b/i.test(type) || /campaign/i.test(type)) return;
  const title = headerArgument(source, "title");
  if (!title) return;
  const missing = (message: string): void => report("missing-section", title.from, title.to - title.from, message);
  // King of the Hill style scenarios are won by Victory Points instead.
  if (!/^\s*==+\s+Victory (?:Conditions?|Points)\b/im.test(code)) {
    missing("This Scenario has no Victory Conditions section. Say how to win.");
  }
  if (!/\bPlayer Count\b/i.test(code)) {
    missing("This Scenario has no Player Count. Add it to the Player Setup.");
  }
}

// What templates/ leave to be filled in: "..." as a whole line, list item or
// labelled value, "... Rounds", and the story's stand-in. An ellipsis inside a
// sentence is ordinary text.
const PLACEHOLDERS = [
  /^[ \t]*(?:[-+][ \t]+)?(?:\*[^*\n]+:\*[ \t]*)?(\.\.\.)[ \t]*$/dgm,
  /^[ \t]*(\.\.\.)[ \t]+Rounds[ \t]*$/dgm,
  /(_\.\.\.[^_\n]*set the story \.\.\._)/dg,
];

function checkPlaceholders(source: string, code: string, report: Report): void {
  const message = "This is still the template's placeholder. Write your own text or delete the line.";
  for (const pattern of PLACEHOLDERS) {
    for (const match of code.matchAll(pattern)) {
      const [from, to] = match.indices?.[1] ?? [0, 0];
      report("placeholder", from, to - from, message);
    }
  }
  const title = headerArgument(source, "title");
  if (title?.content.trim() === "...") {
    report("placeholder", title.from, title.to - title.from, "The Scenario has no title yet. Write one.");
  }
}

/** Warnings about contradictions in a scenario's source, in the order of the text. */
export function checkScenario(source: string): Finding[] {
  const code = withoutComments(source);
  const lines = splitLines(code);
  const sections = splitSections(lines);
  const findings: Finding[] = [];
  const report: Report = (rule, from, length, message) => {
    findings.push({ from, to: from + length, severity: "warning", rule, message });
  };
  checkEvents(sections, lastRound(sections), report);
  checkPlayerCount(lines, sections, report);
  checkSections(source, code, report);
  checkPlaceholders(source, code, report);
  return findings.sort((a, b) => a.from - b.from);
}
