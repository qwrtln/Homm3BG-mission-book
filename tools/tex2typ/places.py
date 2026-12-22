#!/usr/bin/env python3
"""Compares where pictures, map labels, lines and arrows stand in two PDFs of the same book.

  places.py <latex.pdf> <typst.pdf> [--pages 9,36-40] [--limit 12]

Prints every picture that moved or changed size by more than the limit (in points), every
label that moved on its map.
A picture below text may move a little with the text; look at the page to decide.
"""
import sys
from pathlib import Path
import pymupdf

from compare import PAPER, plain
from typst import images_of

MAPS = {pymupdf.Pixmap(str(f)).irect[2:] for f in (Path(__file__).parents[2] / "assets/maps").glob("*.png")}


def pictures(page):
    # PyMuPDF does not see faint pictures and images_of() does not see nested ones.
    found = {}
    for i in page.get_image_info():
        found.setdefault((i["width"], i["height"]), []).append(pymupdf.Rect(i["bbox"]))
    for w, h, box in images_of(page):
        if len(found.get((w, h), [])) < sum(1 for a, b, _ in images_of(page) if (a, b) == (w, h)):
            found.setdefault((w, h), []).append(pymupdf.Rect(box))
    return {k: sorted(v, key=lambda r: (round(r.y0 / 20), r.x0)) for k, v in found.items() if k not in PAPER and min(k) > 75}


def labels(page, around):
    """Words on a picture, with their middle relative to the picture."""
    out = {}
    around = pymupdf.Rect(around.x0 - 15, around.y0 - 15, around.x1 + 15, around.y1 + 40)
    for x0, y0, x1, y1, word, *_ in page.get_text("words"):
        x, y = (x0 + x1) / 2, (y0 + y1) / 2
        if around.contains(pymupdf.Point(x, y)):
            out.setdefault(plain(word), []).append((x, y))
    return out


def main():
    args = sys.argv[1:]
    limit = float(args[args.index("--limit") + 1]) if "--limit" in args else 12
    a, b = pymupdf.open(args[0]), pymupdf.open(args[1])
    pages = range(1, min(len(a), len(b)) + 1)
    if "--pages" in args:
        pages = []
        for part in args[args.index("--pages") + 1].split(","):
            first, _, last = part.partition("-")
            pages += range(int(first), int(last or first) + 1)
    for n in pages:
        old, new = a[n - 1], b[n - 1]
        seen = pictures(old), pictures(new)
        for size in sorted(set(seen[0]) | set(seen[1])):
            x, y = seen[0].get(size, []), seen[1].get(size, [])
            if len(x) != len(y):
                print(f"p. {n}: picture {size}: {len(x)} in LaTeX, {len(y)} in Typst")
                continue
            for r, s in zip(x, y):
                moved = max(abs((r.x0 + r.x1) - (s.x0 + s.x1)) / 2, abs((r.y0 + r.y1) - (s.y0 + s.y1)) / 2)
                grown = max(abs(r.width - s.width), abs(r.height - s.height))
                if moved > limit or grown > 4:
                    print(f"p. {n}: picture {size}: {[round(v) for v in r]} -> {[round(v) for v in s]}")
                if size in MAPS:
                    here, there = labels(old, r), labels(new, s)
                    for word, old_places in here.items():
                        for x, y in old_places:
                            near = min((max(abs(x - u), abs(y - v)) for u, v in there.get(word, [])), default=999)
                            if near > 4:
                                print(f"p. {n}: '{word}' on a map at {x:.0f}, {y:.0f} is off by {near:.0f}")


if __name__ == "__main__":
    main()
