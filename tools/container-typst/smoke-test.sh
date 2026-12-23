#!/usr/bin/env bash
# Checks a freshly built image. It runs inside the image, with a checkout of the
# repository as the working directory. It rewrites the translation files, so use
# a checkout that you can throw away.
#
#   tools/container-typst/smoke-test.sh <x86_64|aarch64>
set -euo pipefail

expected_arch=$1
scenario=coops/sentinels
out="$(mktemp -d)"
trap 'rm -rf -- "$out"' EXIT

echo "Architecture: $(uname -m)"
[[ "$(uname -m)" == "$expected_arch" ]]

typst --version
po4a --version | head -n 1
python3 -c 'import cv2, numpy, pymupdf; print("cv2", cv2.__version__, "numpy", numpy.__version__, "pymupdf", pymupdf.__version__)'

# compile <output> [typst options]: fails on an error or a missing font.
compile() {
  local output=$1
  shift
  typst compile "$@" main.typ "$output" 2> "${out}/log" || {
    cat "${out}/log" >&2
    exit 1
  }
  cat "${out}/log" >&2
  if grep -q "unknown font family" "${out}/log"; then
    echo "A font is missing." >&2
    exit 1
  fi
}

# The real English book.
compile "${out}/en.pdf"
pdfinfo "${out}/en.pdf" | grep "^Pages:"

# po4a with our Typst module, then one translated Scenario.
tools/translate.sh
compile "${out}/pl.pdf" --input lang=pl --input "scenario=${scenario}"

# The tools behind tools/compare_pages.sh.
pdftoppm -png -singlefile -f 1 -l 1 "${out}/en.pdf" "${out}/en"
pdftoppm -png -singlefile -f 1 -l 1 "${out}/pl.pdf" "${out}/pl"
magick montage "${out}/en.png" "${out}/pl.png" -tile 2x1 -geometry +0+0 "${out}/both.png"
python3 tools/pdf_screenshot_diff.py "${out}/en.pdf" "${out}/pl.pdf" \
  --output-dir "${out}/diff" --before-page 1 --after-page 1 --force-output

echo "Smoke test passed."
