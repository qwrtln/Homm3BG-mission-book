#!/usr/bin/env python3
"""Compares the golden frames and the table cells of two PDFs of the same book: number, size and
where the cells stand inside their frame.

  frames.py <latex.pdf> <typst.pdf> [--limit 3]

Prints each frame whose size differs by more than the limit (in points), and each whose cells
stand elsewhere in it. The exit code is 1 if there are any.
"""
import argparse, sys
import pymupdf


def near(color, r, g, b):
    return color and len(color) == 3 and max(abs(color[0] - r), abs(color[1] - g), abs(color[2] - b)) < 0.02


def frames(page):
    lines, cells = [], []
    for d in page.get_drawings():
        if near(d.get("color"), 0.859, 0.792, 0.525) and d["rect"].height > 20 and d["rect"].width > 20:
            lines.append(d["rect"])
        elif near(d.get("color"), 0.467, 0.329, 0.243):
            cells.append(d["rect"])
    result = []
    for f in sorted(lines, key=lambda r: (r.x0 > 290, r.y0)):
        inside = sorted((c for c in cells if f.contains((c.tl + c.br) / 2)), key=lambda c: (round(c.y0), c.x0))
        result.append((f, inside))
    return result


parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("latex"), parser.add_argument("typst")
parser.add_argument("--limit", type=float, default=3)
o = parser.parse_args()
bad, count = 0, 0
for number, (old, new) in enumerate(zip(pymupdf.open(o.latex), pymupdf.open(o.typst)), 1):
    old, new = frames(old), frames(new)
    count += len(new)
    if len(old) != len(new):
        bad += 1
        print(f"p. {number}: {len(old)} frames in LaTeX, {len(new)} in Typst")
        continue
    for (f, a), (g, b) in zip(old, new):
        what = []
        if max(abs(f.width - g.width), abs(f.height - g.height)) > o.limit:
            what.append(f"frame {f.width:.0f} x {f.height:.0f} in LaTeX, {g.width:.0f} x {g.height:.0f} in Typst")
        if len(a) != len(b):
            what.append(f"{len(a)} cells in LaTeX, {len(b)} in Typst")
        elif a:
            off = max(max(abs((c.y0 - f.y0) - (d.y0 - g.y0)), abs((c.y1 - f.y0) - (d.y1 - g.y0)), abs((c.x0 - f.x0) - (d.x0 - g.x0)), abs((c.x1 - f.x0) - (d.x1 - g.x0))) for c, d in zip(a, b))
            if off > o.limit:
                what.append(f"cells up to {off:.0f} pt elsewhere in the frame")
        if what:
            bad += 1
            print(f"p. {number}: " + "; ".join(what))
print(f"{count} frames, {bad} differ")
sys.exit(bool(bad))
