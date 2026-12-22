#!/usr/bin/env bash
# Builds every Scenario as a PDF of its own, with the feedback page, in every language.
#   tools/tex2typ/singles.sh <folder>
set -euo pipefail
cd "$(dirname "$0")/../.."
out=$1
mkdir -p "$out"
one() {
  typst compile --root . --font-path assets/fonts --ignore-system-fonts \
    --input lang="$2" --input scenario="${1%.typ}" --input feedback=1 "$4" "$3/$(basename "$1" .typ)-$2.pdf"
}
export -f one
for file in coops/*.typ clash/*.typ campaigns/*.typ; do
  for language in en pl fr cs de ru; do echo "$file $language $out main.typ"; done
done > "$out/jobs.txt"
for file in draft-scenarios/{coops,clash,alliances,campaigns}/*.typ; do echo "$file en $out draft-scenarios/drafts.typ"; done >> "$out/jobs.txt"
xargs -a "$out/jobs.txt" -P 6 -L 1 bash -c 'one "$@" || echo "FAILED: $1 $2"' _
echo "$(wc -l < "$out/jobs.txt") PDFs in $out"
