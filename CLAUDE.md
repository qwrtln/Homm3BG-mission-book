# Homm3BG Mission Book

Two projects share this repository. They share no tooling. A change touches
either the book (repository root) or `web/`, not both; only the repository-wide
lint rules span the two. The builder compiles the book's `.typ` files in the
browser, so a change to `lib/` or `templates/` reaches it too.

1. **The Mission Book** — a fan-made book of scenarios, written in Typst, for *Heroes of
   Might & Magic III: The Board Game*, built at the repository root. This file
   covers it.
2. **The scenario builder** — a browser app under `web/` that lets a
   contributor write a scenario, compile it in-browser and open a pull request
   without a local toolchain. See `web/CLAUDE.md`; nothing below applies
   to it except the repository-wide lint rules.

## The book

### Vocabulary

- **Mission Book** — the finished, community-vetted, playtested document
  (`main.typ`, one file for all languages).
- **Draft Scenarios** — the companion booklet (`draft-scenarios/`), where a
  scenario incubates before it graduates into the Mission Book. Use the
  `graduate-scenario` skill to promote one.
- **Scenario categories** — three top-level modes, each a directory and a book
  section:
  - **Clash** (`clash/`) — competitive, player-vs-player.
  - **Cooperative** / **Coop** (`coops/`) — players against the scenario.
  - **Campaign** (`campaigns/`) — linked multi-scenario stories, grouped into
    Castle-named subsections (e.g. "The Queen's Gambit").
  `draft-scenarios/` mirrors these and adds `alliances/`.
- **Random Scenario** (`sections/random_scenario.typ`) — guidelines for
  generating an ad-hoc scenario instead of playing a fixed one. Every type it
  generates (Free-for-All, Grail, King of the Hill) is Clash-style; it has no
  Coop or Campaign equivalent.
- **Competitive Play** (@sections/competitive_play.typ) — custom rules for
  *fair competitive play*.

### Structure

`main.typ` lists every file in book order: title page → intro/ToC → Introduction
→ Coop → Clash → Random Scenario → Campaign → Competitive Play → Credits → back
cover. `draft-scenarios/drafts.typ` does the same for the Draft Scenarios. For
adding a scenario (templates, registration) see `docs/scenarios.md`.

All layout is in `lib/book.typ` (the Random Scenario's drawings have their own
`lib/random-scenario.typ`). Scenario files hold text and a few plain
commands from it; people who don't program write and translate them. The syntax
and the commands are in `docs/typst.md`. Fix a layout problem in the shared
place, or with a visible spacing or break command in the scenario. Never put a
long calculation into a scenario file.

A scenario file opens with `#scenario(...)` and carries an Author, a Source
link, an italic flavor-text blurb, and Player Setup (including Player Count). That header block is the source for a scenario's "hook" elsewhere in
the book — do not invent a second one.

Icons are written `:<name>:` and come from `assets/glyphs/<name>.svg`.

### Building

Run every `tools/` script through the container wrapper:
`./run.sh tools/build.sh [args]` (see `docs/container.md`). Script flags and
examples are in `docs/scripts.md`. A book builds in seconds: build and look at
the pages after every change to `lib/book.typ`, in every language.

`tools/build.sh` passes its choices to Typst as `--input`: `lang`, `scenario`,
`feedback`, `commit`, `mono`. The printable mode is not ported. A change to
`lib/book.typ` can break the monochrome book (`-m`) alone, so build that too.
PDF files in the repository root are build results and ignored — do not commit
them.

### Translations

English is the only source. `po4a.cfg` maps each `.typ` file to
`translations/<file>.typ/<lang>.po`, and `tools/translate.sh` generates
`<dir>/translated/<lang>/`. Languages: pl, fr, cs, de, ru. Never run `po4a
po4a.cfg` itself; the script says why. How a `.typ` file is cut into strings is
in `tools/po4a/Locale/Po4a/Typst.pm`.

- Never hand-edit a file under a `translated/` directory. It is generated.
- Adding a `.typ` file to the book means adding its `po4a.cfg` entry too;
  `check-po4a-entries.yaml` fails the pull request otherwise.
- Changing only the markup of an English string makes its translations fuzzy.
  Change the `msgid` in the `.po` files along with it.
- `templates/<lang>/` holds the templates in the other languages, for the builder.
  They are written by hand, not by po4a: change them along with `templates/`.
- The English `.typ` files hold only what the English page needs, and nothing
  for other languages. Each command that stands alone is one string in the
  `.po` files, and a translation keeps its own places, sizes and breaks there
  (`docs/typst.md`, "When a translation needs another layout"). Do not make it
  follow English.
- Changing an English command makes it fuzzy in five languages, and they show
  the English one until fixed. Update `msgid` and `msgstr` along with it.

### Translating

- Edit only `translations/<file>.typ/<lang>.po` of the target language. The
  `.typ` files, the `.pot` and other languages' `.po` stay untouched, even
  for a layout fix; an English source change belongs in a separate pull
  request, which the user opens.
- Terminology comes from the language's glossary,
  `https://raw.githubusercontent.com/Heegu-sama/Homm3BG/main/glossaries/<lang>.md`;
  read it before translating. Done means every string you wrote matches it. A
  term it lacks follows that language's existing `.po` files.
- When a scenario's translation becomes complete, its `README.md` row gets
  links in place of that language's `-` cells, copied from the other rows.

### Pull requests

A pull request that changes a scenario's pages carries comparison
screenshots. Build the scenario (`./run.sh tools/build.sh [<lang>] -s
<scenario>`), then run the comparison for its kind of change:

- **Scenario update** — `./run.sh tools/compare_pages.sh -s <scenario> -g`:
  published version against yours, changes highlighted. Description: a few
  lines on what changed and why, then the screenshots.
- **New or complete translation** — `./run.sh tools/compare_pages.sh en -s
  <scenario>`: English against the translation, no highlighting. Title
  `[<LANG>] <Scenario name>`, e.g. `[FR] Wandering Dragons`. Description: the
  screenshots alone.
- **Partial translation change** — `./run.sh tools/compare_pages.sh <lang> -s
  <scenario> -g`. Title and description as for a complete translation.

Images land in `screenshots/`, and the agent cannot upload them: after
creating the pull request, tell the user to drag them into its description.

### Contributions in LaTeX

The book was LaTeX before. Old builder drafts and forks can still send `.tex`
files. They come over with `tools/tex2typ/convert.py` (`docs/typst.md`,
"Bringing over a LaTeX scenario"); until that is done,
`check-tex-scenarios.yaml` fails the pull request.

## Repository-wide lint rules

`.github/workflows/lint-files.yaml` runs on every pull request and fails on:

- Whitespace that breaks @.editorconfig, in any tracked file.
- In `.typ` files, an uncapitalized book term: Attack Die (plural Attack Dice),
  Card, Cube, Deck, Faction, Field, Grail, Hero, Level, Obelisk, Round,
  Scenario, Tile, Unit. Append
  `// no-check-caps` to exempt a line.
- In `.typ` files, a plain space between a number and a glyph: write
  `2~:gold:`, not `2 :gold:`. Append `// no-check-hard-space` to
  exempt a line. A `.po` string that copies such a source line keeps the `~`
  too, or po4a marks it fuzzy.
- In `.typ` files, a Roman numeral range with a hyphen: write `(IV--V)`, not
  `(IV-V)`.
- A scenario (a file with `#scenario(`) missing its `README.md` row
  (a link containing `en-<file name>-color/`) or, outside campaigns, its exact
  title in `.github/scripts/scenario-authors.json`.

## Subagents

When you spin up a subagent, run it on the `sonnet` model. If the `herdr`
skill is available (`HERDR_ENV=1`), launch the subagent through it, in its own
Herdr pane. Otherwise, use the Agent tool with `model: "sonnet"`.
