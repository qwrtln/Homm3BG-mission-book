#!/usr/bin/env bash
# Shows that every lint rule fails on a file that breaks it. Works in a clone, not here.
#   tools/tex2typ/lint_negative.sh <empty folder for the clone>
set -uo pipefail
cd "$(dirname "$0")/../.."
root=$PWD
git clone -q --depth 1 "file://$root" "$1" && cd "$1" || exit 1

failures() {
  python3 "$root/tools/tex2typ/run_workflow.py" ".github/workflows/$1.yaml" "$2" | sed -n 's/^FAIL *//p' | tr '\n' ';'
}
bad=0
# try <workflow> <job> <rule that must fail> <command that breaks a file>
try() {
  bash -c "$4"
  git add -A
  local got
  got=$(failures "$1" "$2")
  if [[ "$got" == "$3;" ]]; then echo "ok    $3: fails after: $4"; else echo "WRONG $3: got '$got' after: $4"; bad=1; fi
  git reset -q --hard
}
if [[ -n "$(failures lint-files linters)$(failures check-po4a-entries tablint)" ]]; then echo "The clone does not pass as it is"; exit 1; fi
s=coops/sentinels.typ
try lint-files linters "Check tabs" "printf '\ttext\n' >> $s"
try lint-files linters "Check trailing whitespace" "printf 'text \n' >> $s"
try lint-files linters "Find wrong caps" "echo 'Take one card.' >> $s"
try lint-files linters "Find wrong caps" "echo 'All heroes and units.' >> $s"
try lint-files linters "Check hard spaces before glyphs" "echo 'Gain 2 :gold: now.' >> $s"
try lint-files linters "Check hard spaces before glyphs" "echo 'Gain 2 :might-12: now.' >> $s"
try lint-files linters "Check Roman numeral ranges" "echo 'Near (IV-V)' >> $s"
try lint-files linters "Check scenario registration" "sed -i 's/title: \[Sentinels\]/title: [Sentries]/' $s"
try lint-files linters "Check scenario registration" "cp $s clash/new_one.typ"
try check-po4a-entries tablint "Check po4a.cfg entries" "cp $s coops/new_one.typ"
exit "$bad"
