#!/usr/bin/env bash
# Fails when a pull request adds or changes a scenario in LaTeX, as old drafts of the Scenario
# Builder and forks can. The books are made from the .typ files, so the scenario would be merged and be in
# no book. BASE is what the pull request is compared with; in the workflow, the commit before it.
set -euo pipefail

base=${BASE:-HEAD^1}
folders=(clash coops campaigns alliances sections draft-scenarios 'translations/*.tex/*')
changed() { git diff --name-only --no-renames --diff-filter="$1" "$base" -- "${folders[@]}" | grep -E '\.(tex|po|pot)$' || true; }

files=$(changed AM | grep -v '/main\.tex$' || true)
lists=$(changed AM | grep '/main\.tex$' || true)
if [[ -z "$files$lists" ]]; then
  echo "No scenario in LaTeX was added or changed."
  exit 0
fi

message=$(
  echo "## Thank you for your contribution!"
  echo
  echo "**Your work is not lost, and you don't need to do anything.**"
  echo "This red cross is a reminder for us. The book is now written in Typst, and your files are in the"
  echo "older LaTeX format. A maintainer converts them, and then they can go into the book."
  echo
  echo "### For the maintainer"
  echo
  echo "Work on the branch of this pull request. More in \`docs/typst.md\`, \"Bringing over a LaTeX scenario\"."
  for file in $files; do
    echo
    if [[ "$file" == translations/* ]]; then
      echo "Translation \`$file\`: see \"Translations\" in that section. Then remove the file: \`git rm $file\`"
      continue
    fi
    typ=${file%.tex}.typ
    # A scenario that has a .typ file is in the book already, however git sees the .tex one.
    if [[ -f "$typ" ]]; then
      echo "Changed: \`$file\`"
      echo
      echo "1. See how it differs from the last LaTeX version of the book:"
      echo "   \`git diff \"\$(git log -1 --format=%H --diff-filter=D origin/main -- $file)^\" -- $file\`"
      echo "2. Make the same change in \`$typ\` by hand. Don't convert the file: that would undo the work on its layout."
      echo "3. \`git rm -f $file\`"
      continue
    fi
    echo "New: \`$file\`"
    echo
    echo "1. \`python3 tools/tex2typ/convert.py $file\` writes \`$typ\`."
    if [[ "$file" == draft-scenarios/* ]]; then book=draft-scenarios/drafts.typ; else book=main.typ; fi
    echo "2. Add \`#add(\"${file%.tex}\")\` to \`$book\`."
    echo "3. Build it, and look at the pages: \`./run.sh tools/build.sh -s $(basename "$file" .tex)\`"
    echo "4. Add its row to \`README.md\` and its title to \`.github/scripts/scenario-authors.json\`."
    echo "5. \`git rm $file\`"
  done
  for file in $lists; do
    echo
    echo "The old list of scenarios is no longer used: \`git rm $file\`"
  done
)
echo "$message"
[[ -z "${GITHUB_STEP_SUMMARY:-}" ]] || echo "$message" >> "$GITHUB_STEP_SUMMARY"
echo "::error title=You don't need to do anything::Your scenario is not lost. It is in the older LaTeX format, and a maintainer converts it to Typst. The steps for the maintainer are in the summary of this check."
exit 1
