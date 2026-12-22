#!/usr/bin/env bash
# Brings the .po files up to date with the English .typ files and writes the
# translated .typ files into the translated/ folders.
#
#   tools/translate.sh [language] [-s|--scenario SEARCH]... [po4a options]
#
# Without a language it does all of them. -s takes only the files whose path contains SEARCH.
#
# It runs po4a once for every file listed in po4a.cfg. One run for all of them would
# not do: po4a then wants a string such as "Player Setup" to have the same
# translation in every file, and prints it in English everywhere if it does not.

set -euo pipefail
cd "$(dirname "$0")/.."

languages=$(sed -n 's/^\[po4a_langs\] *//p' po4a.cfg)
options=()
searches=()
check=1
while [[ $# -gt 0 ]]; do
  case "$1" in
    [a-z][a-z])
      if [[ " $languages " != *" $1 "* ]]; then
        echo "Error: Invalid language code '$1'. Valid codes are: $languages" >&2
        exit 1
      fi
      languages=$1
      options+=(--target-lang "$1")
      ;;
    -s|--scenario)
      searches+=(-e "${2:?"$1 needs something to search for"}")
      shift
      ;;
    --no-translations)
      check=0
      options+=("$1")
      ;;
    *) options+=("$1") ;;
  esac
  shift
done
[[ ${#searches[@]} -gt 0 ]] || searches=(-e "")

export PERL5LIB="$PWD/tools/po4a${PERL5LIB:+:$PERL5LIB}"
settings=$(grep -v '^\[type:' po4a.cfg)
files=$(grep '^\[type:' po4a.cfg | grep -F "${searches[@]}") || {
  echo "po4a.cfg lists no file that matches your search." >&2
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

jobs=$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4)
printf '%s\n' "$files" \
  | tr '\n' '\0' \
  | xargs -0 -P "$jobs" -I{} bash -c 'translate "$@"' _ "$settings" {} ${options[@]+"${options[@]}"} \
  | sed -E 's/Split mode, creating a temporary POT://g; /^ *(\([0-9]+ entries\))?$/d; /^PO file for language [a-z]+ is missing/d'

# po4a can end without an error and without a file, so look for the files.
[[ $check == 1 ]] || exit 0
missing=0
while read -r _ _ source _; do
  for language in $languages; do
    output="$(dirname "$source")/translated/$language/$(basename "$source")"
    # po4a writes nothing if there is nothing to translate, as on the title page (its .po file
    # has only the header), or no .po file yet. The English file takes its place.
    strings=$(grep -c '^msgid ' "translations/$(basename "$source")/$language.po" 2>/dev/null || true)
    if [[ "${strings:-0}" -le 1 ]]; then
      mkdir -p "$(dirname "$output")"
      cp "$source" "$output"
    fi
    if [[ ! -f "$output" ]]; then
      echo "Not written: $output" >&2
      missing=1
    fi
  done
done <<< "$files"
exit "$missing"
