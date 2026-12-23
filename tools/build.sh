#!/usr/bin/env bash

source tools/.language_base.sh

DRAFTS_MODE=0
OPTIMIZE=1
FEEDBACK_PAGE=0
MONO=0
SCENARIO_SEARCH=""
ARGS=""

usage() {
  echo "Usage: $0 [language] [-m|--mono] [-d|--drafts] [-s|--scenario SEARCH] [-f|--feedback] [-n|--no-optimize] [--args ARGUMENTS]"
  echo "Example: $0 pl -s sentinels"
  echo
  echo "Positional arguments:"
  echo "  language           Language code (${valid_languages[*]})"
  echo "                     Defaults to 'en' if not specified"
  echo "                     (Incompatible with --drafts)"
  echo
  echo "Options:"
  echo "  -m, --mono         Monochrome, for printing in black and white"
  echo "  -d, --drafts       Build the Draft Scenarios"
  echo "  -s, --scenario     Build a single Scenario matching the input given"
  echo "  -f, --feedback     Append the feedback page to a single Scenario"
  echo "  -n, --no-optimize  Don't make the PDF of a single Scenario smaller"
  echo "  --args             Additional arguments for Typst (e.g., \"--pages 2\")"
  echo "  -h, --help         Show this help message"
  echo
  echo "Not available: -p|--printable."
  exit 1
}

not_available() {
  echo "Error: $1 is not available with Typst." >&2
  exit 1
}

while [[ $# -gt 0 ]]; do
  arg="$1"
  shift

  # Turn combined short options into single ones: -fn is -f -n
  if [[ $arg =~ ^-[a-z]{2,}$ ]]; then
    if [[ $arg == *s* ]]; then
      echo "Error: -s option must be specified separately as it requires an argument" >&2
      usage
    fi
    letters="${arg:1}"
    arg="-${letters:0:1}"
    set -- "-${letters:1}" "$@"
  fi

  case "$arg" in
    -d|--drafts) DRAFTS_MODE=1 ;;
    -f|--feedback) FEEDBACK_PAGE=1 ;;
    -n|--no-optimize|--no-gs) OPTIMIZE=0 ;;
    -m|--mono) MONO=1 ;;
    -p|--printable) not_available "the printable mode" ;;
    -s|--scenario|--args)
      if [[ $# -lt 1 ]]; then
        echo "Error: $arg requires an argument" >&2
        usage
      fi
      if [[ $arg == --args ]]; then ARGS="$1"; else SCENARIO_SEARCH="$1"; fi
      shift
      ;;
    -h|--help) usage ;;
    *)
      echo "Error: Unexpected argument '$arg'" >&2
      usage
      ;;
  esac
done

if [[ "$DRAFTS_MODE" -eq 1 && "$LANGUAGE" != "en" ]]; then
  echo "Error: Language selection is incompatible with drafts mode" >&2
  exit 1
fi
if [[ "$DRAFTS_MODE" -eq 1 && -n "$SCENARIO_SEARCH" ]]; then
  echo "Error: Scenario selection is incompatible with drafts mode" >&2
  exit 1
fi
if [[ "$FEEDBACK_PAGE" -eq 1 && -z "$SCENARIO_SEARCH" ]]; then
  echo "Error: Feedback page is appended only to single scenarios (-s option)" >&2
  exit 1
fi

INPUTS=(--input "lang=$LANGUAGE")
SCENARIO=""
if [[ -n "$SCENARIO_SEARCH" ]]; then
  FILE=$(tools/_find_scenario.sh "$SCENARIO_SEARCH") || exit 1
  SCENARIO=$(basename "$FILE" .typ)
  INPUTS+=(--input "scenario=${FILE%.typ}")
  [[ "$FEEDBACK_PAGE" -eq 1 ]] && INPUTS+=(--input feedback=1)
  if [[ "$LANGUAGE" != "en" && "$FILE" == draft-scenarios/* ]]; then
    echo "Error: Draft Scenarios exist only in English" >&2
    exit 1
  fi
fi

# The workflows set this: the PDF then names the commit it was built from instead of the version.
if [[ -n "$HOMM3_GITHUB_BUILD" ]]; then
  INPUTS+=(--input "commit=$(git rev-parse HEAD)")
fi

# Recolored copies of the maps, for the monochrome mode. A copy is made again when its map or the converter changes.
MAPS_CACHE=cache/monochrome-maps
monochrome_map() {
  local map=$1 copy="$MAPS_CACHE/${1##*/}" hash
  hash=$(cat "$map" tools/to_monochrome.py | md5sum | cut -d ' ' -f 1)
  [[ -f "$copy" && "$(cat "${copy%.png}.hash" 2>/dev/null)" == "$hash" ]] && return
  echo "Converting $map to monochrome..."
  : > "${copy%.png}.hash"
  # shellcheck disable=SC2086  # $CONVERT holds several words
  cp "$map" "$copy" && $CONVERT "$copy" && echo "$hash" > "${copy%.png}.hash"
}

if [[ "$MONO" -eq 1 ]]; then
  INPUTS+=(--input mono=1)
  MAPS=(assets/maps/*.png)
  # A single Scenario needs the maps its file names. The Random Scenario puts some names together.
  if [[ -n "$SCENARIO" && "$SCENARIO" != random_scenario ]]; then
    MAPS=()
    while read -r name; do
      [[ -f "assets/maps/$name" ]] && MAPS+=("assets/maps/$name")
    done < <(grep -o '"[^"]*\.png"' "$FILE" | tr -d '"' | sed 's|^maps/||' | sort -u)
  fi
  if [[ ${#MAPS[@]} -gt 0 ]]; then
    mkdir -p "$MAPS_CACHE"
    # The container ships OpenCV; elsewhere uv installs it.
    CONVERT="python3 tools/to_monochrome.py"
    if [[ -z "$HOMM3BG_CONTAINER" ]]; then
      CONVERT="uv run -q --with numpy --with opencv-python-headless python3 tools/to_monochrome.py"
    fi
    export MAPS_CACHE CONVERT
    export -f monochrome_map
    jobs=$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4)
    printf '%s\0' "${MAPS[@]}" | xargs -0 -P "$jobs" -I{} bash -c 'monochrome_map "$1"' _ {} || {
      echo "Failed to convert the maps to monochrome." >&2
      exit 1
    }
  fi
fi

if [[ "$LANGUAGE" != "en" ]]; then
  FILTER=()
  if [[ -n "$SCENARIO" ]]; then
    FILTER=(-s "/$SCENARIO.typ" -s sections/language_metadata.typ -s sections/feedback_page.typ)
  fi
  if ! tools/translate.sh "$LANGUAGE" ${FILTER[@]+"${FILTER[@]}"} --no-update; then
    echo -e "---\npo4a failed for language ${LANGUAGE}, please fix the errors."
    find translations -path "*.typ/$LANGUAGE.po" -exec msgfmt -c --check-format -o /dev/null '{}' \;
    exit 1
  fi
fi

BOOK=main.typ
PDF="main_${LANGUAGE}.pdf"
if [[ "$DRAFTS_MODE" -eq 1 ]]; then
  BOOK=draft-scenarios/drafts.typ
  PDF=draft-scenarios/drafts.pdf
elif [[ -n "$SCENARIO" ]]; then
  PDF="${SCENARIO}.pdf"
fi

printf 'Compiling...'
# shellcheck disable=SC2086  # $ARGS holds several arguments
if ! LOG=$(typst compile --root . --font-path assets/fonts --ignore-system-fonts "${INPUTS[@]}" $ARGS "$BOOK" "$PDF" 2>&1); then
  printf 'failed\n%s\n' "$LOG"
  echo -e "\nFailed to build the document. See the error above."
  exit 1
fi
echo "done"
[[ -n "$LOG" ]] && echo "$LOG"  # warnings

if [[ -n "$SCENARIO" && "$OPTIMIZE" -eq 1 ]]; then
  tools/optimize.sh -f "$PDF" && mv "${PDF%.pdf}_optimized.pdf" "$PDF"
fi

# In the container there is no viewer: run.sh opens the file.
if [[ -z "$HOMM3BG_CONTAINER" && -z "$CI" ]]; then
  case "$(uname -s)" in
    Darwin*) open "$PDF" &> /dev/null & ;;
    Linux*) xdg-open "$PDF" &> /dev/null & ;;
    MINGW*|MSYS*|CYGWIN*) start "$PDF" &> /dev/null & ;;
  esac
fi

echo "$PDF"
