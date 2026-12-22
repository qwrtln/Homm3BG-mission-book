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
pages=$(pdfinfo "$folder/typst.pdf" | awk '/^Pages/ {print $2}')

page() {
  render() { pdftoppm -png -singlefile -f "$1" -l "$1" "$2"; }
  magick montage png:<(render "$1" "$2/latex.pdf") png:<(render "$1" "$2/typst.pdf") \
    -tile 2x1 -geometry +0+0 "$2/$3-$(printf %02d "$1").png"
}
export -f page
seq "$pages" | xargs -P 4 -I{} bash -c 'page "$@"' _ {} "$folder" "$name"
echo "$pages pages in $folder"
