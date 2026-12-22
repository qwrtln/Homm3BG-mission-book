#!/usr/bin/env bash
# Makes a PDF smaller for publishing. The pictures lose a little; the text does not change.

source tools/.language_base.sh

INPUT_FILE="main_${LANGUAGE}.pdf"

while [[ $# -gt 0 ]]; do
  case $1 in
    -d|--drafts)
      INPUT_FILE="draft-scenarios/drafts.pdf"
      shift
      ;;
    -f|--file)
      if [[ -z "$2" || "$2" == -* ]]; then
        echo "Error: Argument for $1 is missing" >&2
        exit 1
      fi
      INPUT_FILE="$2"
      shift 2
      ;;
    --cmyk)
      echo "Error: CMYK is not available with Typst yet." >&2
      exit 1
      ;;
    *)
      echo "Error: Unknown option $1" >&2
      echo "Usage: $0 [language] [-d|--drafts] [-f|--file FILE]" >&2
      exit 1
      ;;
  esac
done

# The container ships PyMuPDF; elsewhere uv installs it.
python_runner=(python3)
if [[ -z "$HOMM3BG_CONTAINER" ]]; then
  python_runner=(uv run --with pymupdf python3)
fi
"${python_runner[@]}" tools/shrink_pdf.py "$INPUT_FILE" "${INPUT_FILE%.*}_optimized.${INPUT_FILE##*.}"
