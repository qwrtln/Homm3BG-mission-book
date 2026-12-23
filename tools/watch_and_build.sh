#!/usr/bin/env bash

source tools/.language_base.sh

usage() {
  echo "Usage: $0 [LANGUAGE] [--container|-c]"
  echo "Watch the .typ files of all Scenarios and rebuild the one that changes."
  echo "In case of non-English languages, watch po files instead."
  echo ""
  echo "Each file gets its own entr process, so editing coops/sentinels.typ triggers:"
  echo "  tools/build.sh en -s sentinels --no-optimize"
  echo ""
  echo "Options:"
  echo "  LANGUAGE           Two-letter language code (default: en)"
  echo "  --container, -c    Run build.sh via ./run.sh container wrapper"
  echo "  --help, -h         Show this help message"
  echo ""
  echo "Examples:"
  echo "  $0           # Watch English files"
  echo "  $0 fr -c     # Watch French translations, build in container"
  echo ""
  echo "Press Ctrl-C to stop all watchers."
  exit 1
}

CONTAINER=""

while [[ $# -gt 0 ]]; do
  case $1 in
    -c|--container)
        CONTAINER="./run.sh"
        shift
        ;;
    *) usage ;;
  esac
done

if [[ "$LANGUAGE" == "en" ]]; then
  files=$(grep -l -E '^#(scenario|chapter)\(' coops/*.typ clash/*.typ campaigns/*.typ sections/*.typ draft-scenarios/*/*.typ)
else
  files=$(ls translations/*.typ/"$LANGUAGE.po")
fi

for file in $files; do
  if [[ "$LANGUAGE" == "en" ]]; then
    name=$(basename "$file" .typ)
  else
    name=$(basename "$(dirname "$file")" .typ)
  fi
  echo "$file" | entr -cps "echo 'Detected changes in \"$file\"'; $CONTAINER tools/build.sh $LANGUAGE -s $name --no-optimize" &
done

echo "Waiting for changes in $(wc -w <<< "$files") files"
wait
