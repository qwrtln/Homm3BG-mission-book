import assert from "node:assert/strict";
import test from "node:test";
import { withReadmeRow } from "../../shared/readme-row.ts";
import { readRepoFile } from "../helpers/repo.ts";

const BUILDS = "https://raw.githubusercontent.com/qwrtln/Homm3BG-mission-book-build-artifacts";

function row(name: string, stem: string): string {
  return `        <tr>
            <td>${name}</td>
            <td align="center"><a href="${BUILDS}/en-${stem}-color/${stem}_en.pdf">click</a></td>
            <td align="center"><a href="${BUILDS}/en-${stem}-mono/${stem}_en_mono.pdf"><em>click</em></a></td>
        </tr>
`;
}

function readme(...rows: string[]): string {
  return `# Book

#### Draft Scenarios
<table>
    <tbody>
        <tr>
            <td align="center">-</td>
        </tr>
${rows.join("")}    </tbody>
</table>

#### Mission Book Scenarios
<table>
    <tbody>
${row("⚔️ Published (2)", "published")}    </tbody>
</table>
`;
}

function source(title: string, players?: string): string {
  const line = players === undefined ? "" : `  *Player Count:* ${players}\n`;
  return `#scenario(\n  type: [Clash Scenario],\n  title: [${title}],\n)\n\n== Player Setup\n\n${line}`;
}

const VALLEY = row("🤝 Valley (1-7)", "valley");
const BOMBS = row("⚔️ Bombs (2)", "bombs");
const GOLD = row("🍻⚔️ Gold (1, 2, or 4)", "gold");
const EXERCISE = row("🗺️ Exercise (2)", "exercise");
const RULES = row("🗺️ Coop Campaign Rules (-)", "coop_campaign_rules");

const MONOLITHS = "draft-scenarios/clash/three_monoliths.typ";

function add(book: string, path: string, text: string): string {
  const next = withReadmeRow(book, path, text, "Fallback");
  assert.ok(next !== null, "nothing changed");
  return next;
}

for (const [category, icon, before] of [
  ["coops", "🤝", BOMBS],
  ["clash", "⚔️", GOLD],
  ["alliances", "🍻", EXERCISE],
  ["campaigns", "🗺️", RULES],
] as const) {
  test(`a new ${category} draft goes after the last row of its category`, () => {
    const book = readme(VALLEY, BOMBS, GOLD, EXERCISE, RULES);
    const added = row(`${icon} New One (3)`, "new_one");
    assert.equal(
      add(book, `draft-scenarios/${category}/new_one.typ`, source("New One", "3")),
      book.replace(before, added + before),
    );
  });

  test(`the first ${category} row goes where drafts.typ has the category`, () => {
    const others = [VALLEY, BOMBS, GOLD, EXERCISE].filter((other) => !other.includes(`<td>${icon}`));
    const book = readme(...others, RULES);
    const added = row(`${icon} New One (3)`, "new_one");
    assert.equal(
      add(book, `draft-scenarios/${category}/new_one.typ`, source("New One", "3")),
      book.replace(before, added + before),
    );
  });
}

test("a table with no scenario yet takes the row", () => {
  const book = readme();
  const added = row("⚔️ Three Monoliths (3)", "three_monoliths");
  assert.equal(
    add(book, MONOLITHS, source("Three Monoliths", "3")),
    book.replace("    </tbody>", `${added}    </tbody>`),
  );
});

test("Player Count is written in the README's style", () => {
  for (const [value, shown] of [
    ["2--4", "2-4"],
    ["2 or 3", "2 or 3"],
    ["1, 2 or 4", "1, 2 or 4"],
    ["4 (2vs2)", "4"],
    ["2--4 or 6 (free-for-all or 2vs2, 2vs2vs2, 3vs3)", "2-4 or 6"],
    ["2 // a note", "2"],
    ["...", "-"],
    [undefined, "-"],
  ] as const) {
    const next = add(readme(), MONOLITHS, source("Three Monoliths", value));
    assert.ok(next.includes(`<td>⚔️ Three Monoliths (${shown})</td>`), `${value} gave no (${shown})`);
  }
});

test("the title is plain text, escaped for HTML", () => {
  const next = add(readme(), MONOLITHS, source('1\\. Rock \\<b\\> & "Roll" --- *now*', "2"));
  assert.ok(next.includes("<td>⚔️ 1. Rock &lt;b&gt; &amp; &quot;Roll&quot; — now (2)</td>"), next);
});

test("a source with no readable title uses the scenario's name", () => {
  assert.ok(add(readme(), MONOLITHS, "== Player Setup\n").includes("<td>⚔️ Fallback (-)</td>"));
});

test("a row that is already right stays as it is", () => {
  const book = add(readme(VALLEY, BOMBS), MONOLITHS, source("Three Monoliths", "3"));
  assert.equal(withReadmeRow(book, MONOLITHS, source("Three Monoliths", "3"), "x"), null);
});

test("a changed title or Player Count updates the row in place, never adding a second", () => {
  const book = readme(row("⚔️ Old Title (2)", "three_monoliths"), BOMBS);
  const next = add(book, MONOLITHS, source("Three Monoliths", "2--3"));
  assert.equal(next, book.replace("Old Title (2)", "Three Monoliths (2-3)"));
});

test("a changed category moves the row and its icon", () => {
  const book = readme(row("⚔️ Three Monoliths (3)", "three_monoliths"), BOMBS, EXERCISE, RULES);
  const next = add(book, "draft-scenarios/campaigns/three_monoliths.typ", source("Three Monoliths", "3"));
  assert.equal(next, readme(BOMBS, EXERCISE, row("🗺️ Three Monoliths (3)", "three_monoliths"), RULES));
});

test("Windows line breaks are kept", () => {
  const book = readme(BOMBS).replaceAll("\n", "\r\n");
  const next = add(book, MONOLITHS, source("Three Monoliths", "3"));
  const added = row("⚔️ Three Monoliths (3)", "three_monoliths").replaceAll("\n", "\r\n");
  assert.equal(
    next,
    book.replace(BOMBS.replaceAll("\n", "\r\n"), (bombs) => bombs + added),
  );
});

test("without the table the README is left alone", () => {
  const text = source("Three Monoliths", "3");
  for (const book of ["", "# Book\n", "#### Draft Scenarios\nSoon.\n\n#### Other\n<table>\n<tbody>\n</tbody>\n"]) {
    assert.equal(withReadmeRow(book, MONOLITHS, text, "x"), null);
  }
});

test("a path outside the draft categories gets no row", () => {
  for (const path of ["clash/a.typ", "draft-scenarios/sections/a.typ", "draft-scenarios/clash/a.tex"]) {
    assert.equal(withReadmeRow(readme(), path, source("A", "2"), "x"), null);
  }
});

// --- the repository's real README -----------------------------------------

/** The icons of the Draft Scenarios rows, in the order of the table. */
function draftIcons(book: string): string[] {
  const table = book.slice(book.indexOf("#### Draft Scenarios"), book.indexOf("#### Mission Book Scenarios"));
  return [...table.matchAll(/<td>(🤝|⚔️|🍻|🗺️)/gu)].map((match) => match[1]);
}

for (const [category, icon] of [
  ["coops", "🤝"],
  ["clash", "⚔️"],
  ["alliances", "🍻"],
  ["campaigns", "🗺️"],
] as const) {
  test(`the real README takes a ${category} row and changes nothing else`, () => {
    const book = readRepoFile("README.md");
    const stem = "zz_readme_row_probe";
    const next = add(book, `draft-scenarios/${category}/${stem}.typ`, source("Probe", "3"));
    const added = row(`${icon} Probe (3)`, stem);
    assert.equal(next.replace(added, ""), book);

    const icons = draftIcons(next);
    const order = ["🤝", "⚔️", "🍻", "🗺️"];
    assert.deepEqual(
      icons,
      [...icons].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
    );
    const at = next.indexOf(added);
    assert.ok(at < next.indexOf("en-coop_campaign_rules-color/"));
    assert.ok(at < next.indexOf("#### Mission Book Scenarios"));
  });
}
