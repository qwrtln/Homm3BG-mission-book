#!/usr/bin/env bash
# Finds a Scenario by a part of its title or file name, and prints the path of its file.
# Questions and messages go to the terminal, not into the output.

if [[ -z "$1" ]]; then
  echo "Usage: $0 <search_term>" >&2
  exit 1
fi

INPUT=$1
SEARCH_DIRS="campaigns clash coops sections draft-scenarios"

# One line for every Scenario and section that has a title: path:title
list_titles() {
  local file title
  find $SEARCH_DIRS -name "*.typ" -not -path "*/translated/*" | sort | while read -r file; do
    title=$(sed -n -E 's/^(#chapter\(| *)title: \[(.*)\],.*/\2/p' "$file" | head -n 1)
    [[ -n "$title" ]] && echo "$file:${title//\\/}"
  done
}

RESULTS=()
while IFS= read -r line; do
  RESULTS+=("$line")
done < <(list_titles | grep -i -F -- "$INPUT")
COUNT=${#RESULTS[@]}

if [[ "$COUNT" -eq 0 ]]; then
  echo "No files found matching '$INPUT'." >&2
  exit 1
fi

SELECTION=1
# The full name of a file needs no question, even if other names contain it.
for i in "${!RESULTS[@]}"; do
  if [[ "$(basename "${RESULTS[$i]%%:*}" .typ)" == "$INPUT" ]]; then
    SELECTION=$((i + 1))
    COUNT=1
  fi
done

if [[ "$COUNT" -gt 1 ]]; then
  {
    echo "Found $COUNT files matching '$INPUT':"
    echo ""
    for i in "${!RESULTS[@]}"; do
      echo -e "[$((i + 1))] \033[1;32m${RESULTS[$i]%%:*}\033[0m"
      echo "    ${RESULTS[$i]#*:}"
      echo ""
    done
    echo -n "Select a file (1-$COUNT) or press Enter to cancel: "
  } >&2
  read -r SELECTION
  if ! [[ "$SELECTION" =~ ^[0-9]+$ && "$SELECTION" -ge 1 && "$SELECTION" -le "$COUNT" ]]; then
    echo "Selection cancelled or invalid." >&2
    exit 1
  fi
fi

FILE="${RESULTS[$((SELECTION - 1))]%%:*}"
BOOK=main.typ
[[ "$FILE" == draft-scenarios/* ]] && BOOK=draft-scenarios/drafts.typ
if ! grep -q "add(\"${FILE%.typ}\")" "$BOOK"; then
  echo -e "Note: \033[1;32m$BOOK\033[0m does not list this file yet, so the whole book will not contain it." >&2
  echo "Add this line there: #add(\"${FILE%.typ}\")" >&2
fi
echo "$FILE"
