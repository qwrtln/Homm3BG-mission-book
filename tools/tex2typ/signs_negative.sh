#!/usr/bin/env bash
# Shows that no sign in a translation breaks the build or vanishes without a word. Works in a clone, not here.
#   tools/tex2typ/signs_negative.sh <empty folder for the clone>
# Every line below is put into a Polish .po file in turn, as the translation of one string. It must
# be printed as typed, or lead to a warning and the English text. Needs typst, po4a and poppler.
set -euo pipefail
cd "$(dirname "$0")/../.."
root=$PWD
git clone -q --depth 1 "file://$root" "$1"
cd "$1"
python3 - "$1" <<'PY'
import pathlib, re, subprocess, sys

PRINTED = {  # translation: what the page must say
    "Koszt 5$ i $x": "Koszt 5$ i $x",
    "mniej <3 oraz <abc> tu": "mniej <3 oraz <abc> tu",
    "pisz do ja@dom i @Ala": "pisz do ja@dom i @Ala",
    "Scenariusz #5 i #F6 i # sam": "Scenariusz #5 i #F6 i # sam",
    "#dialogue -- Tak, prosze": "– Tak, prosze",
    "Znak #Haslo w tekscie": "Znak #Haslo w tekscie",
    "cudzy ` znak": "cudzy ` znak",
    "ukos // dalej /* i dalej": "ukos // dalej /* i dalej",
    "adres https://a_b.pl/x tu": "adres https://a_b.pl/x tu",
    "ma_podkreslnik i 2*3 razem": "ma_podkreslnik i 2*3 razem",
    '#link("https://a.pl")[Strona](dopisek)': "Strona(dopisek)",
    '#link("https://a.pl")[Strona2].Dalej': "Strona2.Dalej",
    '#text(dark-red)[Kwota 7$ @ #8]': "Kwota 7$ @ #8",
    "klamry { i } oraz [nawias]": "klamry { i } oraz [nawias]",
    "- na poczatku": "- na poczatku",
    "= rowne": "= rowne",
    "*gruby $9*": "gruby $9",
}
WARNED = {  # translation: a word of the warning
    "a *gruby": "*", "a _kursywa": "_", "a [nawias": "[", "a nawias]": "]", "*a _b* c_": "closed",
    "[*a] b*": "closed", r"\textbf{gruby}": "not Typst", "2~:zloto:": ":zloto:", "#pogrub[x]": "#pogrub",
    "#link(<nie-ma>)[x]": "<nie-ma>", "#text(dark-red[x]": "without a )", "#link(„https://a.pl”)[x]": "quotation marks",
    "koniec \\": "at its end",
}
source, po = "coops/close_to_enemies.typ", pathlib.Path("translations/close_to_enemies.typ/pl.po")
text = po.read_text(encoding="utf-8")
# Plain strings of the first page, one for every case.
entries = [m for m in re.finditer(r'^msgid "([^"\\\n]{4,})"\nmsgstr "[^"\n]*"$', text, re.M) if ":" not in m[1]]
cases = [*PRINTED, *WARNED]
assert len(entries) >= len(cases), f"only {len(entries)} strings for {len(cases)} cases"
quote = lambda s: s.replace("\\", "\\\\").replace('"', '\\"')
for entry, case in zip(entries, cases):
    text = text.replace(entry[0], f'msgid "{entry[1]}"\nmsgstr "{quote(case)}"')
po.write_text(text, encoding="utf-8")
run = subprocess.run(["tools/translate.sh", "pl", "-s", source, "-s", "sections/language_metadata", "--no-update"], capture_output=True, text=True)
warnings = re.sub(r"\s+", " ", run.stdout + run.stderr)
build = subprocess.run(["typst", "compile", "--root", ".", "--font-path", "assets/fonts", "--ignore-system-fonts",
                        "--input", "lang=pl", "--input", "scenario=coops/close_to_enemies", "main.typ", "x.pdf"], capture_output=True, text=True)
if build.returncode:
    sys.exit("The build stops:\n" + build.stderr[:1500])
squeeze = lambda s: re.sub(r"[\s\u00ad\u2010-]+", "", s.replace("−", "-"))
page = squeeze(subprocess.run(["pdftotext", "x.pdf", "-"], capture_output=True, text=True).stdout)
bad = 0
for case, expected in PRINTED.items():
    good = squeeze(expected).lower() in page.lower()
    bad += not good
    print("ok    printed:" if good else "WRONG not printed:", case)
for case, word in WARNED.items():
    good = any(word in w and re.sub(r"\s+", " ", case).split("[")[0][:9] in w for w in re.split(r"(?=close_to_enemies\.typ:\d+)", warnings))
    bad += not good
    print("ok    warned:" if good else "WRONG no warning:", case)
sys.exit(bool(bad))
PY
