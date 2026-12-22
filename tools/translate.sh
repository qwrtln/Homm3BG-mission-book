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
configs=$(mktemp -d)
trap 'rm -rf "$configs"' EXIT

rest=$(grep -v '^\[type:' po4a.cfg)
number=0
while read -r line; do
  number=$((number + 1))
  printf '%s\n\n%s\n' "$rest" "$line" > "$configs/$(printf '%03d' $number).cfg"
done < <(grep '^\[type:' po4a.cfg | grep -F "$search")

if [[ $number -eq 0 ]]; then
  echo "po4a.cfg lists no file that matches '$search'." >&2
  exit 1
fi

# The paths in the configs are relative to the repository.
printf '%s\n' "$configs"/*.cfg \
  | xargs -P "$(nproc)" -I{} po4a --srcdir "$PWD" --destdir "$PWD" "$@" {} \
  | { grep -v "^ *([0-9]* entries)$" || true; }
