# Build and Utility Scripts

This page documents all the available bash scripts for building, optimizing, and managing the Heroes 3 Mission Book project.
All the scripts are in the `tools/` directory.
It is assumed that all the scripts are run from the root directory of the repository.

## **build.sh**

The main script for generating PDF files from the `.typ` source files.

**Dependencies:**

- [Typst](https://github.com/typst/typst) 0.15 or newer
- [po4a](https://github.com/mquinson/po4a) for translation handling - only if building in a language other than English
- [Python](https://www.python.org/) with [PyMuPDF](https://pymupdf.readthedocs.io/) for `-s`, see [optimize.sh](#optimizesh)
- [uv](https://docs.astral.sh/uv/) for `-m`, outside the container, see [to_monochrome.py](#to_monochromepy)

**Usage:**
```bash
tools/build.sh [language] [-m|--mono] [-d|--drafts] [-s|--scenario SEARCH] [-f|--feedback] [-n|--no-optimize] [--args ARGUMENTS] [-h|--help]
```

**Arguments:**

- `language`: Language code (defaults to 'en' if not specified)
- Valid options: `en`, `pl`, `fr`, `cs`, `de`, and `ru`
- Note: Language selection is incompatible with drafts mode

**Options:**

- `-m, --mono`: Monochrome, for printing in black and white: no pictures behind the pages, black glyphs, letters on the unit glyphs, recolored maps
- `-d, --drafts`: Generate draft scenarios
- `-s, --scenario <SEARCH>`: Build only the scenario matching the input given, a part of its title or file name (incompatible with `-d`)
- `-f, --feedback`: Append the feedback page to a single scenario
- `-n, --no-optimize`: Don't make the PDF of a single scenario smaller
- `--args <ARGUMENTS>`: More arguments for Typst
- `-h, --help`: Show help message

A monochrome build writes the same file name as a color build.
The printable mode (`-p`) is not available with Typst.

**Examples:**

```bash
# Build the English version (default)
tools/build.sh

# Build the French version
tools/build.sh fr

# Build draft scenarios
tools/build.sh -d

# Build the Polish version in monochrome
tools/build.sh pl --mono

# Build Sentinels scenario - this will produce sentinels.pdf file
tools/build.sh -s sentinels

# Build the 1st scenario of the Inferno campaign (A Devilish Plan) in Czech language
tools/build.sh cs -s devilish
```

A build takes a few seconds. To see your changes while you write, use Typst itself:

```bash
typst watch --root . --font-path assets/fonts --input scenario=coops/sentinels main.typ sentinels.pdf
```

## **translate.sh**

Brings the `.po` files up to date with the English text, and writes the translated `.typ` files into the `translated/` folders.
`build.sh` runs it for you.

**Dependencies:**

- [po4a](https://github.com/mquinson/po4a)

**Usage:**
```bash
tools/translate.sh [language] [-s|--scenario SEARCH]... [po4a options]
```

Without a language it does all of them. `-s` takes only the files whose path contains the text you give.
po4a cannot be run on `po4a.cfg` directly.

**Examples:**

```bash
# After changing an English text: update all .po files
tools/translate.sh --no-translations

# How much of the Czech book is translated?
tools/translate.sh cs --no-update -v
```

## **pdf2image.sh**

Extracts specific pages from a PDF and converts them to high-quality PNG images.

**Dependencies:**

- [Poppler Utils](https://poppler.freedesktop.org/) (pdftoppm) for PDF to image conversion

**Usage:**
```bash
tools/pdf2image.sh (<language> | -d) -r <range>
```

**Mandatory Arguments (choose one):**

- `<language>`: Specify the language of the PDF to convert
- `-d, --drafts`: Use draft scenarios PDF instead of language PDF

**Required:**

- `-r, --range <range>`: Page range to convert (e.g., `1`, `1,3,5`, `1-5`)

**Examples:**

```bash
# Convert page 8 of the English PDF to an image
tools/pdf2image.sh en -r 8

# Convert multiple pages (1, 3, 4, 5) from the draft scenarios PDF
tools/pdf2image.sh -d -r 1,3-5
```

The script saves images to the `screenshots` directory.
It is a good practice to attach screenshots of the generated PDFs to PRs with new scenarios.

## **compare_pages.sh**

Visually compares pages between your local PDF build and a reference version from the main branch on GitHub.

**Dependencies:**

- [cURL](https://curl.se/) for downloading reference files
- [Poppler Utils](https://poppler.freedesktop.org/) (pdftoppm, pdfinfo) for PDF to image conversion
- [ImageMagick](https://imagemagick.org/) (magick) for creating comparison images
- [Python](https://www.python.org/) and [uv](https://docs.astral.sh/uv/) (optional) for `--highlight`; uv installs the Python packages it needs.

**Usage:**
```bash
tools/compare_pages.sh (<language> | -d | -s|--scenario SEARCH) [-r <range> | -a] [OPTIONS]
```

**Mandatory Arguments (choose one):**

- `<language>`: Specify the language for comparison (e.g., `pl`, `fr`, defaults to `en` if unspecified)
- `-d, --drafts`: Compare draft scenarios (mutually exclusive with a non-English `<language>` and `-s`)

**Required, except with `--scenario` or `--all`:**

- `-r, --range <range>`: Page range to compare (e.g., `1`, `1,3-5`, `1-5`). With `--scenario` and no range, every page both files have is compared, so a feedback page missing from your local build is skipped.
- `-a, --all`: Compare every page both files have instead of a page range (mutually exclusive with `-r`)

**Optional:**

- `-s, --scenario <SEARCH>`: Compare against a single scenario.
- `-m, --mono`: Use monochrome version for baseline comparison (published files only)
- `-g, --highlight`: Mark changed areas: added text in green on your build (right), removed text in red on the baseline (left)

**Examples:**

```bash
# Compare page 11 of the French version
tools/compare_pages.sh fr -r 11

# Compare pages 1-10 of drafts
tools/compare_pages.sh -d -r 1-10

# Compare pages 1-2 of the Wandering Dragons scenario
tools/compare_pages.sh -s wandering -r 1-2

# Same, with the changed areas highlighted
tools/compare_pages.sh -s wandering -r 1-2 --highlight

# Compare every page of the Wandering Dragons scenario
tools/compare_pages.sh -s wandering

# Compare every page of the French book, with the changed areas highlighted
tools/compare_pages.sh fr --all --highlight
```

It is a good practice to attach a screenshot of the comparison to the pull request, while updating scenarios.


## continuous_fuzzy_diff.sh

Show changes in already translated entries in continuous mode.
Shows no output if all the translations are up-to-date.
See the [**translation guide**](translations.md) for details.

**Dependencies:**

- [entr](https://eradman.com/entrproject/) on macOS and Linux

**Usage:**
```bash
tools/continuous_fuzzy_diff.sh <path_to_po_file>
```

**Mandatory Arguments:**

- `<path_to_po_file>`: Specify the po file you're working on

**Examples:**

```bash
# See updates in the French translation of the Sentinels scenario
tools/continuous_fuzzy_diff.sh translations/sentinels.typ/fr.po
```

## **optimize.sh**

Makes PDF files several times smaller for publishing: pictures are stored as JPEG, with at most 300 pixels per inch.
Text and links don't change.

**Dependencies:**

- [Python](https://www.python.org/) with [PyMuPDF](https://pymupdf.readthedocs.io/). The container ships it; elsewhere [uv](https://docs.astral.sh/uv/) installs it.

**Usage:**
```bash
tools/optimize.sh [language] [options]
```

**Arguments:**

- `language`: Language code (defaults to 'en' if not specified)

**Options:**

- `-d, --drafts`: Optimize draft scenarios PDF instead of language PDF
- `-f FILE`: Use arbitrary PDF file

**Examples:**

```bash
# Optimize the English version (default)
tools/optimize.sh

# Optimize draft scenarios
tools/optimize.sh -d
```

## **find_fuzzy.sh**

Locates "fuzzy" translations in the PO files for a specific language.

**Dependencies:**

- Standard Unix utilities (grep)

**Usage:**
```bash
tools/find_fuzzy.sh <language>
```

Where `<language>` is the language code (e.g., `en`, `pl`, `fr`, `cs`).

**Example:**
```bash
$ tools/find_fuzzy.sh cs
translations/the_ambushed_accord.typ/cs.po:21:#, fuzzy, no-wrap
translations/the_ambushed_accord.typ/cs.po-22-#| msgid "Cooperative Scenario"
translations/the_ambushed_accord.typ/cs.po-23-msgid "Cooperative Scenario"
...
```

This will search through all Czech translation files and display any translations marked as "fuzzy" with their context.

## **to_monochrome.py**

Draws the dark blue tile backs of a map in black on white. Terrain tiles, cubes, tokens and teal tile backs keep their colors. It changes the files you give it.

`build.sh --mono` runs it on copies of the maps in `cache/monochrome-maps/`, and keeps them for the next build. A copy is made again when its map or the script changes.

The underground tile has teeth all over it. The script remembers the shapes of the teeth and of the tile (`OUTLINE` and `TEETH`, lists of points), and finds the blue tile on any map by them, turned any way. A new map needs nothing for it, as long as the light outline around the tile is there and the tiles are about 200 pixels wide or more. On smaller ones the teeth may come out ragged.

A blue tile with waves is found the same way: the script remembers the shapes of its crescents (`WAVES`), looks for one on the map, lays the whole tile on it and checks the fit. A teal back with waves or teeth keeps its colors. A new map needs no entry anywhere. Very small maps are a limit: with tiles under about 150 pixels wide the waves may be missed.

A map whose round portrait comes out ragged goes into `PORTRAITS`.

**Dependencies:**

- [NumPy](https://numpy.org/) and [OpenCV](https://opencv.org/): the container has them, outside it `build.sh` gets them through [uv](https://docs.astral.sh/uv/)

**Usage:**
```bash
uv run --with numpy --with opencv-python-headless python3 tools/to_monochrome.py <map.png>...
```

## **clean.sh**

Cleans up the project directory by removing everything the other scripts produce: PDF files in the root directory and in `draft-scenarios/`, the `translated`, `cache` and `screenshots` directories.

**Usage:**
```bash
tools/clean.sh
```

## **_find_scenario.sh**

Finds a specific file to be built by the `tools/build.sh` script with the `-s` flag using an input given.
Probably should not be used on its own.

## **release.sh** (legacy)

Automates the process of building and preparing optimized PDF files for release.
It is a legacy script and you should probably use [the workflow](https://github.com/qwrtln/Homm3BG-mission-book/actions/workflows/build-release.yaml) instead.

**Dependencies:**

- Requires `tools/build.sh` and `tools/optimize.sh`

**Usage:**
```bash
tools/release.sh <language>
```

Where `<language>` is the language code (e.g., `en`, `pl`, `cs`).

**Example:**
```bash
tools/release.sh en
```

This builds the English PDF, optimizes it, and creates a file named `Heroes3_English_Fan_Made_Mission_Book_<Version>.pdf` in a release directory.
