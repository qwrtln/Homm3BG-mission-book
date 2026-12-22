#!/usr/bin/env bash
# Brings the .po files up to date with the English .typ files and writes the
# translated .typ files into the translated/ folders.
#
#   tools/translate.sh [-s|--scenario SEARCH] [po4a options]
#
# It runs po4a once for every file listed in po4a.cfg. One run for all of them would
# not do: po4a then wants a string such as "Player Setup" to have the same
# translation in every file, and prints it in English everywhere if it does not.

set -euo pipefail
cd "$(dirname "$0")/.."

search=""
if [[ "${1:-}" == "-s" || "${1:-}" == "--scenario" ]]; then
  search="$2"
  shift 2
fi

export PERL5LIB="$PWD/tools/po4a${PERL5LIB:+:$PERL5LIB}"
settings=$(grep -v '^\[type:' po4a.cfg)
files=$(grep '^\[type:' po4a.cfg | grep -F -- "$search") || {
  echo "po4a.cfg lists no file that matches '$search'." >&2
  exit 1
}

# translate <settings> <the line of one file in po4a.cfg> [po4a options]
translate() {
  local settings=$1 file=$2
  shift 2
  # The paths in po4a.cfg are relative to the repository.
  po4a --srcdir "$PWD" --destdir "$PWD" "$@" <(printf '%s\n\n%s\n' "$settings" "$file")
}
export -f translate

printf '%s\n' "$files" \
  | xargs -d '\n' -P "$(nproc)" -I{} bash -c 'translate "$@"' _ "$settings" {} "$@" \
  | { grep -v "^ *([0-9]* entries)$" || true; }

# po4a can end without an error and without a file, so look for the files.
languages=$(sed -n 's/^\[po4a_langs\] *//p' po4a.cfg)
missing=0
while read -r _ _ source _; do
  for language in $languages; do
    output="$(dirname "$source")/translated/$language/$(basename "$source")"
    if [[ ! -f "$output" ]]; then
      echo "Not written: $output" >&2
      missing=1
    fi
  done
done <<< "$files"
exit "$missing"
