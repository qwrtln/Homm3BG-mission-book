#!/usr/bin/env bash

source tools/.language_base.sh

DRAFTS_MODE=0
OPTIMIZE=1
FEEDBACK_PAGE=0
SCENARIO_SEARCH=""
ARGS=""

usage() {
  echo "Usage: $0 [language] [-d|--drafts] [-s|--scenario SEARCH] [-f|--feedback] [-n|--no-optimize] [--args ARGUMENTS]"
  echo "Example: $0 pl -s sentinels"
  echo
  echo "Positional arguments:"
  echo "  language           Language code (${valid_languages[*]})"
  echo "                     Defaults to 'en' if not specified"
  echo "                     (Incompatible with --drafts)"
  echo
  echo "Options:"
  echo "  -d, --drafts       Build the Draft Scenarios"
  echo "  -s, --scenario     Build a single Scenario matching the input given"
  echo "  -f, --feedback     Append the feedback page to a single Scenario"
  echo "  -n, --no-optimize  Don't make the PDF of a single Scenario smaller"
  echo "  --args             Additional arguments for Typst (e.g., \"--pages 2\")"
  echo "  -h, --help         Show this help message"
  echo
  echo "Not available yet: -m|--mono and -p|--printable."
  exit 1
}

not_yet() {
  echo "Error: $1 is not available with Typst yet." >&2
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
    -m|--mono) not_yet "the monochrome mode" ;;
    -p|--printable) not_yet "the printable mode" ;;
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

# shellcheck disable=SC2086  # $ARGS holds several arguments
if ! typst compile --root . --font-path assets/fonts --ignore-system-fonts "${INPUTS[@]}" $ARGS "$BOOK" "$PDF"; then
  echo -e "\nFailed to build the document. See the error above."
  exit 1
fi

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
