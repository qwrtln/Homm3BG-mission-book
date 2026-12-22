#!/usr/bin/env python3
"""Bring a LaTeX scenario over to Typst.

  convert.py clash/bloody_grail.tex [--pdf built.pdf]    writes clash/bloody_grail.typ
  convert.py --po clash/bloody_grail.tex                 writes translations/bloody_grail.typ/*.po

See docs/typst.md, "Bringing over a LaTeX scenario".
"""

import argparse
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from latex import Inline, events  # noqa: E402
from typst import Pictures, Writer  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]


def links():
    """Where \\pagelink{Title} leads: the label of a scenario is its file name."""
    found = {}
    for path in [*ROOT.glob("c*/*.tex"), *ROOT.glob("sections/*.tex"), *ROOT.glob("draft-scenarios/*/*.tex")]:
        for event in events(path.read_text(encoding="utf-8")):
            if event[0] == "scenario":
                found[event[2][2]] = path.stem.replace("_", "-")
            elif event[0] == "addsection":
                found[event[1][0]] = path.stem.replace("_", "-")
            elif event[0] == "campaign":
                found[event[1]] = path.stem.replace("_", "-")
    return found


def convert(path, pdf=None):
    source = path.read_text(encoding="utf-8")
    writer = Writer(Inline("en", links()), Pictures(pdf, ROOT / "assets"), path.stem.replace("_", "-"))
    body = writer.write(events(source))
    return '#import "/lib/book.typ": *\n\n' + body


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("source", type=pathlib.Path)
    parser.add_argument("--pdf", help="a PDF of the LaTeX version, to read map positions from")
    parser.add_argument("--stdout", action="store_true")
    options = parser.parse_args()
    text = convert(options.source, options.pdf)
    if options.stdout:
        print(text, end="")
    else:
        options.source.with_suffix(".typ").write_text(text, encoding="utf-8")


if __name__ == "__main__":
    main()
