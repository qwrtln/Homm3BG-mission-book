#!/usr/bin/env python3
"""Counts the translated, fuzzy and untranslated strings of the .tex and of the .typ translations.

A Typst string is one paragraph or list item, a LaTeX string often a whole list, so the numbers
differ. What must hold: a file that is complete in LaTeX is complete in Typst, and one that is
not has no more translated words than before. The exit code is 1 if a complete file lost something.
"""
import collections, pathlib, sys
import polib

ROOT = pathlib.Path(__file__).resolve().parents[2] / "translations"
total, bad = collections.defaultdict(collections.Counter), []
for tex in sorted(ROOT.glob("*.tex/*.po")):
    typ = ROOT / tex.parent.name.replace(".tex", ".typ") / tex.name
    seen = []
    for kind, path in (("LaTeX", tex), ("Typst", typ)):
        if not path.exists():
            bad.append(f"{path} is missing"); break
        entries = [e for e in polib.pofile(str(path)) if not e.obsolete]
        c = collections.Counter("fuzzy" if e.fuzzy else "translated" if e.msgstr else "untranslated" for e in entries)
        total[tex.stem, kind].update(c)
        seen.append(c)
        if kind == "Typst" and any("\\svg" in e.msgstr or "\\text" in e.msgstr or "\\item" in e.msgstr for e in entries):
            bad.append(f"{path} still has LaTeX in it")
    if len(seen) == 2 and not (seen[0]["fuzzy"] or seen[0]["untranslated"]) and (seen[1]["fuzzy"] or seen[1]["untranslated"]):
        bad.append(f"{typ.relative_to(ROOT)}: complete in LaTeX, now {seen[1]['fuzzy']} fuzzy and {seen[1]['untranslated']} untranslated")
for (language, kind), c in sorted(total.items()):
    print(f"{language} {kind}: {c['translated']} translated, {c['fuzzy']} fuzzy, {c['untranslated']} untranslated")
print("\n".join(bad))
sys.exit(bool(bad))
