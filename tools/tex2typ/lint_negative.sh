#!/usr/bin/env bash
# Shows that every lint rule fails on a file that breaks it. Works in a clone, not here.
#   tools/tex2typ/lint_negative.sh <empty folder for the clone>
set -uo pipefail
cd "$(dirname "$0")/../.."
root=$PWD
# The rules read text files only, so the pictures and fonts stay out of the clone.
git clone -q --depth 1 --no-checkout "file://$root" "$1" && cd "$1" || exit 1
git sparse-checkout set --no-cone '/*' '!/assets' '!/web'
git checkout -q
export BASE=HEAD # what check-tex-scenarios.sh compares with; here nothing is committed
clone=$PWD

failures() {
  python3 "$root/tools/tex2typ/run_workflow.py" ".github/workflows/$1.yaml" "$2" | sed -n 's/^FAIL *//p' | tr '\n' ';'
}
if [[ -n "$(failures lint-files linters)$(failures check-po4a-entries tablint)$(failures check-tex-scenarios convert)" ]]; then echo "The clone does not pass as it is"; exit 1; fi

number=0
# try <workflow> <job> <rule that must fail> <command that breaks a file>. Each runs in its own copy, 6 at a time.
try() {
  number=$((number + 1))
  local log="$clone.$number.log" copy="$clone.$number"
  while (( $(jobs -rp | wc -l) >= 6 )); do wait -n || true; done
  (
    cp -r "$clone" "$copy" && cd "$copy" || exit 1
    bash -c "$4"
    git add -A --sparse
    got=$(failures "$1" "$2")
    if [[ "$got" == "$3;" ]]; then echo "ok    $3: fails after: $4"; else echo "WRONG $3: got '$got' after: $4"; fi
  ) > "$log" 2>&1 &
}
s=coops/sentinels.typ
try lint-files linters "Check tabs" "printf '\ttext\n' >> $s"
try lint-files linters "Check trailing whitespace" "printf 'text \n' >> $s"
try lint-files linters "Find wrong caps" "echo 'Take one card.' >> $s"
try lint-files linters "Find wrong caps" "echo 'All heroes and units.' >> $s"
try lint-files linters "Check hard spaces before glyphs" "echo 'Gain 2 :gold: now.' >> $s"
try lint-files linters "Check hard spaces before glyphs" "echo 'Gain 2 :might-12: now.' >> $s"
try lint-files linters "Check hard spaces before glyphs" "echo 'Gain 2 :might-yellow: now.' >> $s"
try lint-files linters "Check hard spaces before glyphs" "echo 'Gain 2 :might-yellow-12: now.' >> $s"
try lint-files linters "Check Roman numeral ranges" "echo 'Near (IV-V)' >> $s"
try lint-files linters "Check scenario registration" "sed -i 's/title: \[Sentinels\]/title: [Sentries]/' $s"
try lint-files linters "Check scenario registration" "cp $s clash/new_one.typ"
try check-po4a-entries tablint "Check po4a.cfg entries" "cp $s coops/new_one.typ"
try check-tex-scenarios convert "Check for scenarios in LaTeX" "cp coops/sentinels.tex draft-scenarios/coops/new_one.tex"
try check-tex-scenarios convert "Check for scenarios in LaTeX" "echo '% change' >> clash/bloody_grail.tex"
try check-tex-scenarios convert "Check for scenarios in LaTeX" "echo '% change' >> draft-scenarios/clash/main.tex"
try check-tex-scenarios convert "Check for scenarios in LaTeX" "echo >> translations/bloody_grail.tex/fr.po"
wait
for ((i = 1; i <= number; i++)); do cat "$clone.$i.log"; done
! grep -q "^WRONG" "$clone".*.log
