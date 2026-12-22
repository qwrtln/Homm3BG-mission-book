#!/usr/bin/env python3
"""Compares where every line of text stands in two PDFs of the same book.

  lines.py <latex.pdf> <typst.pdf> [--limit 6] [--all]

For every page: the share of words that stand within the limit (in points) of their place in
LaTeX, and the first word that moved. Without --all only pages with a
shift above the limit are listed. The exit code is 1 if there are any.
"""
import sys
import pymupdf

from compare import plain


def words(page):
    found = {}
    for x0, y0, x1, y1, word, *_ in page.get_text("words"):
        found.setdefault(plain(word), []).append((x0, y1))
    return found


def shifts(old, new):
    old, new = words(old), words(new)
    for word, places in old.items():
        left = list(new.get(word, []))
        for x, y in sorted(places, key=lambda p: (p[0] > 297, p[1])):
            if not left:
                break
            near = min(left, key=lambda p: abs(p[0] - x) + abs(p[1] - y))
            left.remove(near)
            yield word, near[0] - x, near[1] - y, x, y


def chapters(pdf):
    """The first page of every chapter, and one page past the end."""
    starts = sorted({page for level, title, page in pdf.get_toc() if title.strip()})
    return [1] + [p for p in starts if p > 1] + [len(pdf) + 1]


def pairs(a, b):
    """Pages that belong together, also if a chapter grew. A page can be None."""
    p, q = chapters(a), chapters(b)
    if len(p) != len(q):
        p, q = [1, len(a) + 1], [1, len(b) + 1]
    for i in range(len(p) - 1):
        size = p[i + 1] - p[i], q[i + 1] - q[i]
        for k in range(max(size)):
            yield (p[i] + k if k < size[0] else None), (q[i] + k if k < size[1] else None)


def main():
    args = sys.argv[1:]
    limit = float(args[args.index("--limit") + 1]) if "--limit" in args else 6
    a, b = pymupdf.open(args[0]), pymupdf.open(args[1])
    bad = 0
    for m, n in pairs(a, b):
        if not m or not n:
            print(f"LaTeX p. {m}, Typst p. {n}: only one of the two has this page")
            bad += 1
            continue
        found = list(shifts(a[m - 1], b[n - 1]))
        total = sum(len(v) for v in words(a[m - 1]).values())
        near = sum(1 for _, dx, dy, *_ in found if abs(dy) <= limit)
        # Vertical shifts count; within a line the words move with every space.
        off = sorted((f for f in found if abs(f[2]) > limit), key=lambda f: (f[3] > 297, f[4]))
        if "--all" in args or near < total:
            bad += near < total
            note = f"first: {off[0][0]!r} at {off[0][3]:.0f}, {off[0][4]:.0f} moved by {off[0][1]:.0f}, {off[0][2]:.0f}" if off else ""
            print(f"p. {m}{'' if m == n else f' ({n})'}: {near}/{total}  {note}")
    return bad > 0


if __name__ == "__main__":
    sys.exit(main())
