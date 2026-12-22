#!/usr/bin/env bash
# Removes everything the scripts in tools/ produce. The sources stay as they are.

rm -rf \
  {campaigns,clash,coops,sections}/translated \
  cache \
  screenshots

# Only files that git ignores: a PDF somebody added to the repository stays.
git ls-files --others --ignored --exclude-standard -- '*.pdf' | grep -E '^(draft-scenarios/)?[^/]*\.pdf$' | xargs rm -f
