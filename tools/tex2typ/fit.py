#!/usr/bin/env python3
"""Finds the word spacing that gives every paragraph the line breaks it has in LaTeX.

  fit.py <language> <main.typ> <latex.pdf> [<main.typ> <latex.pdf>]

Builds each book with a range of settings, compares the first words of the lines, and writes
the paragraphs that need a setting of their own to lib/line-fit.json.
TYPST is the command that compiles, by default "typst".
"""
import json
import os
import subprocess
import sys
import tempfile
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parents[2]
FITS = ROOT / "lib/line-fit.json"
SPACES = [100, 97, 103, 94, 106, 91, 109, 88, 113, 84, 118, 80, 124, 75, 132, 70, 140]
SETTINGS = [(s, 20) for s in SPACES] + [(s, h) for h in (100, 2) for s in (100, 95, 105, 88, 114, 78, 126)]


def letters(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text) if c.isalnum())


def typst(command, main, language, *rest):
    program = os.environ.get("TYPST", "typst").split()
    return subprocess.run(
        [*program, command, "--root", ROOT, "--font-path", ROOT / "assets/fonts", "--ignore-system-fonts",
         "--input", f"lang={language}", main, *rest],
        check=True, capture_output=True, text=True).stdout


def stream(pdf):
    """All letters of a PDF in a row, and the places where a line starts."""
    text, starts, last = [], set(), None
    size = 0
    for page in pymupdf.open(pdf):
        last = None
        for x0, y0, x1, y1, word, *_ in page.get_text("words", flags=0):
            word = letters(word)
            if not word:
                continue
            if last is None or x0 < last[0] - 1 or y1 > last[1] + 30 or y1 < last[1] - 30:
                starts.add(size)
            last = x0, y1
            text.append(word)
            size += len(word)
    return "".join(text), starts


def breaks(book, paragraph, near):
    """Where the lines of the paragraph start, counted in letters."""
    text, starts = book
    places, at = [], text.find(paragraph)
    while at >= 0:
        places.append(at)
        at = text.find(paragraph, at + 1)
    if not places:
        return None
    at = min(places, key=lambda p: abs(p / len(text) - near))
    return tuple(i for i in range(1, len(paragraph)) if at + i in starts)


def main():
    language, books = sys.argv[1], list(zip(sys.argv[2::2], sys.argv[3::2]))
    fits, count = {}, {"kept": 0, "exact": 0, "lines": 0, "unsolved": [], "missing": []}
    with tempfile.TemporaryDirectory(dir=ROOT / "exp" if (ROOT / "exp").exists() else None) as work:
        for main, latex in books:
            keys = json.loads(typst("query", main, language, "<fit-key>", "--field", "value",
                                    "--input", "line-fit=100,20", "--input", "line-fit-keys=1"))

            def build(setting):
                pdf = f"{work}/{setting[0]}-{setting[1]}.pdf"
                typst("compile", main, language, pdf, "--input", f"line-fit={setting[0]},{setting[1]}")
                return stream(pdf)

            with ThreadPoolExecutor(2) as pool:
                variants = list(pool.map(build, SETTINGS))
            old = stream(latex)
            done = 0
            for key, text in keys:
                near = variants[0][0].find(text, done)
                if near >= 0:
                    done = near
                near = done / len(variants[0][0])
                wanted = breaks(old, text, near)
                now = breaks(variants[0], text, near)
                if wanted is None or now is None:
                    if len(text) > 40:
                        count["missing"].append(key)
                    continue
                if wanted == now:
                    count["kept"] += 1
                    continue
                best = None
                for setting, book in zip(SETTINGS, variants):
                    there = breaks(book, text, near)
                    if there is None:
                        continue
                    off = (there != wanted, abs(len(there) - len(wanted)), sum(min((abs(a - b) for b in there), default=99) for a in wanted))
                    if best is None or off < best[0]:
                        best = off, setting
                if best[1] != SETTINGS[0]:
                    fits[key] = list(best[1])
                if not best[0][0]:
                    count["exact"] += 1
                elif not best[0][1]:
                    count["lines"] += 1
                else:
                    count["unsolved"].append(key)
    everything = json.loads(FITS.read_text())
    everything[language] = dict(sorted(fits.items()))
    FITS.write_text(json.dumps(everything, ensure_ascii=False, indent=1).replace("[\n   ", "[").replace(",\n   ", ", ").replace("\n  ]", "]") + "\n")
    print(f"{language}: {count['kept']} paragraphs as they are, {count['exact']} now break as in LaTeX, "
          f"{count['lines']} have as many lines, {len(count['unsolved'])} not solved, {len(count['missing'])} not found")
    for key in count["unsolved"]:
        print("  not solved:", key)
    for key in count["missing"]:
        print("  not found:", key)


main()
