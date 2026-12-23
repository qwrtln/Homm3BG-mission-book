#!/usr/bin/env python3
"""Lists the words of the .tex translations that no longer stand in the .typ translation of the file.

Words that also stand in the English string are left out: those are LaTeX commands and file names.
What is printed must be read by a person. Expected are titles of linked Scenarios (a link now has a
label), words that are now written in capitals, paths, and notes in LaTeX comments.
"""
import pathlib, re, sys
import polib

ROOT = pathlib.Path(__file__).resolve().parents[2] / "translations"


def words(text):
    text = re.sub(r"\\svg(\[[^]]*\])?\{[^}]*\}|:[a-z_0-9-]+:|https?://\S+", " ", text.replace("\\-", "").replace("-", ""))
    text = re.sub(r"\{\\\w+/\S+|\{\\?\w+/\S+|%.*", " ", text)
    return set(re.findall(r"[^\W\d_]{4,}", re.sub(r"\\[a-zA-Z]+", " ", text)))


lost = 0
for tex in sorted(ROOT.glob("*.tex/*.po")):
    if tex.parent.name == "language_metadata.tex":
        continue
    typ = ROOT / tex.parent.name.replace(".tex", ".typ") / tex.name
    here = {w.lower() for e in polib.pofile(str(typ)) if not e.obsolete for w in words(e.msgstr)}
    for e in polib.pofile(str(tex)):
        gone = {w for w in words(e.msgstr) - words(e.msgid) if w.lower() not in here} if not e.obsolete else ()
        if gone:
            lost += len(gone)
            print(f"{tex.parent.name[:-4]} {tex.stem}{' (fuzzy)' if e.fuzzy else ''}: {', '.join(sorted(gone))}")
print(f"{lost} words")
