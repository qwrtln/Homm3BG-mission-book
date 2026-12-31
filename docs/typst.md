# Writing in Typst

The books are written in [Typst](https://typst.app/docs/).
You don't have to know it: a scenario is plain text with a few signs, and this page lists them.
The quickest start is a copy of a [template](https://github.com/qwrtln/Homm3BG-mission-book/tree/main/templates) or of a scenario that looks like yours.

## Text

| You write | You get |
| --- | --- |
| `*Player Count:* 2` | **Player Count:** 2 |
| `_The stones are waning._` | *The stones are waning.* |
| `== Player Setup` | a heading; scenarios print it in capitals |
| `=== Other rules` | a smaller heading |
| `- Take a Card.` | a list item; two spaces before the `-` put it one step deeper |
| `+ Take a Card.` | a numbered list item |
| `/ 0: the army stays` | a list item with your own sign, here "0", in place of the bullet |
| an empty line | a new paragraph |
| `\` at the end of a line | a new line in the same paragraph |
| `10~:gold:` | 10 and the gold glyph, never on two lines |
| `II--III`, `text --- text` | a dash between numbers, a long dash |
| `1st Round`, `2nd Round` | the ending is raised; `#plain("1st")` keeps it on the line |
| `"Few"` | the quotation marks of the language |
| `#text(dark-red)[Bloody Knight]` | colored words |
| `#link("https://...")[Discord]` | a link to a web page |
| `#link(<sentinels>)[Sentinels]` | a link to another scenario |
| `// a note` | nothing: a note for people who read the file |

Write one sentence per line. It makes changes easier to see and to translate.

The signs `* _ # @ $ < \` mean something to Typst.
To print one of them, put a `\` before it: `\#F6`.
A title that starts with a number needs one too: `[1\. Greek Gift]`.

## Glyphs

A name between two colons puts a glyph there: `:gold:`, `:building_materials:`, `:might:`.
The names are the file names in `assets/glyphs/`.
A number after the name changes the size: `:might-12:`.

## The parts of a scenario

```typst
#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Bloody Grail],
  image: "images/bloody-grail.png",
) <bloody-grail>

#columns(2)[
  *Author:* ...

  == Scenario Length
  ...
]
```

- The first line gives you everything on this page. Every file starts with it.
- `#scenario(...)` is the banner. The name in `<...>` is what links to the scenario use: the file name, with `-` for `_`.
    - `lines: 2` makes a taller banner, for a long title.
    - `campaign: [The Queen's Gambit]` goes on the first scenario of a campaign only. It adds the campaign to the table of contents.
- `#columns(2)[ ... ]` holds the text. The columns go down to the foot of the page.
  If a map or a table follows below them, write `#columns(2, fill-page: false)[ ... ]`.
- `#next-column()` starts the next column. `#pagebreak()` starts the next page.
- `#v(1em)` leaves a space of one line. `#v(-1em)` takes one away.

## Maps

```typst
#map("sentinels.png", width: 8.4cm, at: (15cm, 20cm), caption: [2-player Scenario])[
  #label(57%, 9%)[F3]
  #pointer((40%, 80%), (50%, 60%))
]
```

- The file is in `assets/maps/`.
- `at` is the place of the middle of the map, from the left and from the top of the page. Without it the map stands below the text.
- `caption` stands below the map. `caption-x: 30%` moves its middle to the side, and `caption-y: 104%` puts its top at that part of the map's height.
- What stands in `[...]` is drawn on the map. Its places are percentages of the width and the height of the map.
    - `#label` writes a word, `#tag` small blue letters on a dark patch, `#field-name` small golden letters on a dark Tile.
    - `#pointer` draws an arrow through the points you give.
    - `#monolith-entrance(22%, 17%, green)` and `#monolith-exit` put a ring around a Monolith. Give both ends of a pair the same color.
    - `#closed-edge` draws a yellow line through the points you give, where a Hero can't cross.
- Always write words on a map this way, not into the image: only then can they be translated.

## Pictures

- `#picture("art/griffin.png", width: 100%, opacity: 20%)` stands in the text.
- `#backdrop("art/bless.png", x: 10cm, y: 20cm, width: 12cm)` stands behind the text, faint. `mirrored: true` turns it left to right.
- `#framed(picture("art/efreet.png"))` has the golden frame.

The pictures are in `assets/art/`. In the [Scenario Builder](scenarios.md), "Maps & images" shows them.
There you can also upload your own, and insert either kind of command.
A new picture must have its own name, so that it does not replace one the book has.

## Tables

```typst
#game-table(
  title: [Difficulty Settings],
  columns: (17%, 1fr, 1fr),
  header: ([], [Rounds 6 + 7], [Rounds 8 + 9]),
  [Easy], [:bronze: :bronze:], [:silver:],
  [Hard], [:silver: :silver:], [:golden:],
)
```

- `columns` gives one width for each column. `1fr` shares what is left.
- The cells follow row by row. The first cell of a row is its dark label.
- `heights: 1.4cm` makes the rows higher, `heights: (0.9cm, 1.4cm)` each row its own.
- `narrow: true` is for a table inside a column of text.
- `above` in place of a cell joins it with the cell over it.

`lib/book.typ` explains every command and all its settings.

## When a translation needs another layout

A translation is often longer than the English text.
It must still take as many pages, and look like the page before the change.
The English file knows nothing about that. It holds only what the English page needs.
Every command that stands alone is a string in the `.po` file, just as it is in the English file.
Change its values in your translation:

```
msgid "#map(\"chain_link.png\", at: (15cm, 24.57cm), caption: [MAP LAYOUT])"
msgstr "#map(\"chain_link.png\", at: (15cm, 24.3cm), caption: [UKŁAD MAPY])"
```

- If nothing has to change, copy the English command.
- To leave a command out, write `#none`.
- To add a break, put it at the start of the text it comes before: `#colbreak() Warunki Zwycięstwa`. You can use `#colbreak()`, `#next-column(spread: true)`, `#pagebreak()` and `#v(12pt)`. It works for headings and list items too.
- To put paragraphs, list items and headings closer together, add `#show: closer.with(80%)` below the `#scenario(...)` command, with an empty line between them.
- A break has a note behind it, such as `#colbreak() // before: == Map Setup`. It only says where the break is. You can leave it out.
- If a command can't be used, `tools/translate.sh` says why, and the book takes the English one.

A command around paragraphs, such as `#columns(2)[...]`, is not a string. Its paragraphs are.

When somebody changes a command in the English file, it becomes fuzzy in all translations.
Until each of them is updated, they show the English command, with its English text and places.
So look at the `.po` files whenever you change one.

## Bringing over a LaTeX scenario

Old [Scenario Builder](scenarios.md) drafts and older branches can still bring `.tex` files.
A check named "A maintainer converts this scenario to Typst" fails on such a pull request, and lists the steps with the right file names.
The Python scripts need the packages `pymupdf` and `polib`.

**If GitHub says the pull request has conflicts,** no check runs on it, so that list is missing.
This happens to a branch made before the book moved to Typst: it changes files that `main` no longer has.
Merge `main` into the branch, and remove the old list of scenarios:

```bash
git fetch origin
git merge origin/main
git rm -f draft-scenarios/clash/main.tex
```

Git names each such file in a line that starts with `CONFLICT (modify/delete)`.
A scenario or a translation named there stays in your folder: follow its steps below before you commit the merge.

**A new scenario**, for example `draft-scenarios/clash/my_scenario.tex`:

1. Run `python3 tools/tex2typ/convert.py draft-scenarios/clash/my_scenario.tex`. It writes the `.typ` file, and names every LaTeX command it did not carry over.
   With `--pdf my_scenario.pdf`, a PDF of the LaTeX version, maps keep their places.
2. Add `#add("draft-scenarios/clash/my_scenario")` to `draft-scenarios/drafts.typ`.
3. Build it and look at the pages. Text, lists, tables and maps come over; a page break or a space may need your eye.
4. Add its row to `README.md` and its title to `.github/scripts/scenario-authors.json`.
5. Remove the `.tex` file and the old list of scenarios: `git rm -f draft-scenarios/clash/my_scenario.tex draft-scenarios/clash/main.tex`.

**A change to a scenario that is already in Typst:** compare the file with its last LaTeX version on `main`, and make the change in the `.typ` file by hand:

```bash
git diff "$(git log -1 --format=%H --diff-filter=D origin/main -- <file>.tex)^" -- <file>.tex
```

A line that only `main` had at the end shows as removed; leave it as it is.
Don't convert the file: that would undo the work on its layout.
Then remove it with `git rm -f <file>.tex`.

**Translations in `translations/my_scenario.tex/`** of a scenario in the Mission Book:

1. Add the scenario to `po4a.cfg` and run `tools/translate.sh -s my_scenario --no-translations`. It writes the empty `.po` files.
2. Run `python3 tools/tex2typ/convert.py --po clash/my_scenario.tex`. It fills them. Fuzzy strings stay fuzzy. It prints every string it finds no place for.
3. Run the command of step 1 again.

For a change to a translation that is already in Typst, make the change in the `.typ` folder by hand.
