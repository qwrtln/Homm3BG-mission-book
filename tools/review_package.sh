#!/usr/bin/env bash
# Puts a LaTeX PDF and the Typst PDF of the same book side by side, one image per page.
#
#   tools/review_package.sh <latex.pdf> <typst.pdf> <folder> [name]
#
# The folder gets latex.pdf, typst.pdf and <name>-01.png, <name>-02.png, ... with LaTeX on the left.
set -euo pipefail

latex=$1 typst=$2 folder=$3 name=${4:-en}
mkdir -p "$folder"
cp "$latex" "$folder/latex.pdf"
cp "$typst" "$folder/typst.pdf"
work=$(mktemp -d)
pages=$(pdfinfo "$folder/typst.pdf" | awk '/^Pages/ {print $2}')

page() {
  local n
  n=$(printf %02d "$1")
  pdftoppm -png -singlefile -f "$1" -l "$1" "$2/latex.pdf" "$3/a-$n"
  pdftoppm -png -singlefile -f "$1" -l "$1" "$2/typst.pdf" "$3/b-$n"
  magick montage "$3/a-$n.png" "$3/b-$n.png" -tile 2x1 -geometry +0+0 "$2/$4-$n.png"
}
export -f page
seq "$pages" | xargs -P 4 -I{} bash -c 'page "$@"' _ {} "$folder" "$work" "$name"
echo "$pages pages in $folder"
