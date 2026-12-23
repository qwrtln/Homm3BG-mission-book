#!/usr/bin/env bash
# Builds every PDF and runs every check of the move from LaTeX to Typst.
#
#   tools/tex2typ/check_all.sh <folder with the LaTeX PDFs> [folder for the results]
#
# The LaTeX PDFs are book-<language>-color.pdf, drafts-en-color.pdf and
# <scenario>-<language>-color-feedback.pdf, all built from the same commit.
# Needs typst, po4a, poppler, and Python with pymupdf and polib. Takes about three minutes.
# Differences that are known and explained are in report.md of the change; a check that finds
# only those still says "differs".
set -uo pipefail
reference=$(realpath "$1") out=${2:-exp/check}
cd "$(dirname "$0")/../.."
mkdir -p "$out"
here=tools/tex2typ
if command -v lualatex xelatex pdflatex latexmk; then echo "Note: TeX is installed here, but nothing below calls it."; fi

echo "== Translate"
tools/translate.sh --no-update > "$out/translate.txt" 2>&1 || { cat "$out/translate.txt"; exit 1; }

echo "== Build the books"
build() { typst compile --root . --font-path assets/fonts --ignore-system-fonts "${@:3}" "$1" "$2" 2> "$2.log" || echo "FAILED: $2"; }
time {
  for l in en pl fr cs de ru; do build main.typ "$out/$([[ $l == en ]] && echo main || echo $l).pdf" --input lang=$l & done
  build draft-scenarios/drafts.typ "$out/drafts.pdf" &
  wait
}
grep -h -A3 '^warning\|^error' "$out"/*.log

echo "== Build the single Scenarios"
$here/singles.sh "$out/singles"

echo "== Pages, words, pictures, links"
one() {
  local latex=$1 typst=$2 log="$3/$(basename "$2" .pdf).check"
  { python3 tools/tex2typ/starts.py "$latex" "$typst"
    python3 tools/tex2typ/compare.py "$latex" "$typst" --words
    python3 tools/tex2typ/features.py "$latex" "$typst"
    python3 tools/tex2typ/frames.py "$latex" "$typst"
    python3 tools/tex2typ/covered.py "$typst"
    [[ "$typst" == */drafts.pdf || "$typst" == */main.pdf ]] || python3 tools/tex2typ/stranded.py "$typst"
  } > "$log" 2>&1
}
for l in en pl fr cs de ru; do one "$reference/book-$l-color.pdf" "$out/$([[ $l == en ]] && echo main || echo $l).pdf" "$out" & done
one "$reference/drafts-en-color.pdf" "$out/drafts.pdf" "$out" & wait
for f in main pl fr cs de ru drafts; do echo "-- $f"; grep -v 'words only\|{}$' "$out/$f.check" | cut -c1-200; done

echo "== One-letter words at the end of a line"
for l in pl cs; do python3 $here/short_words.py $l "$out/$l.pdf" "$out"/singles/*-$l.pdf; done

echo "== Single Scenarios against LaTeX"
ls "$out"/singles/*.pdf | xargs -P 6 -I{} bash -c 'python3 tools/tex2typ/compare.py "$1/$(basename "$2" .pdf)-color-feedback.pdf" "$2" > "$2.check" 2>&1' _ "$reference" {}
grep -L '^same' "$out"/singles/*.check | while read -r f; do echo "-- $(basename "$f")"; grep -v '^DIFFERS' "$f" | cut -c1-200; done
echo "== Single Scenarios against the book"
python3 $here/same_as_book.py "$out/singles" "$out"

echo "== Translations"
if python3 -c "import polib" 2> /dev/null; then
  python3 $here/po_counts.py
  python3 $here/po_words.py
else
  echo "Not checked: the Python package polib is missing. Run po_counts.py and po_words.py where it is installed."
fi
echo "== LaTeX left in the Typst sources"
grep -nE '\\(svg|text(bf|it)|item|begin|end|section|vspace|node)\b' -r --include='*.typ' --exclude-dir=exp --exclude-dir=translated . || echo "none"
