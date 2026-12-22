#!/usr/bin/env python3
"""Looks for text that flows badly in a two-column PDF made by Typst.

  flow.py <latex.pdf> <typst.pdf>

Reports single lines of a paragraph left at the top or the foot of a column, headings at the
foot of a column, text outside the margins, and headings that are in another column or on
another page than in LaTeX. The exit code is 1 if there is anything to report.
"""
import sys

import pymupdf

from compare import plain
from lines import pairs

MIDDLE = 297.6
FOOT = 772  # the lowest place for a line of text


def columns(page):
    """The text lines of the left and the right column: (top, bottom, left, right, text, bold, size)."""
    found = {0: [], 1: []}
    for block in page.get_text("dict", flags=pymupdf.TEXT_DEHYPHENATE)["blocks"]:
        for line in block.get("lines", []):
            spans = [s for s in line["spans"] if s["text"].strip()]
            if not spans:
                continue
            x0, x1 = min(s["bbox"][0] for s in spans), max(s["bbox"][2] for s in spans)
            base = max(s["origin"][1] for s in spans)
            size = max(s["size"] for s in spans)
            bold = all("Bold" in s["font"] for s in spans)
            if base < 60 or base > 800 or x0 < MIDDLE - 30 and x1 > MIDDLE + 30:
                continue
            side = found[int(x0 > MIDDLE)]
            text = "".join(s["text"] for s in spans)
            old = next((l for l in side if abs(l["y"] - base) < 5), None)
            if old:
                old.update(x0=min(old["x0"], x0), x1=max(old["x1"], x1), text=old["text"] + " " + text,
                           size=max(old["size"], size), bold=old["bold"] and bold)
            else:
                side.append(dict(y=base, x0=x0, x1=x1, text=text, size=size, bold=bold))
    return [sorted(found[i], key=lambda l: l["y"]) for i in (0, 1)]


def headings(pdf, page):
    if not page:
        return {}
    return {plain(l["text"]).replace(" ", ""): side for side, lines in enumerate(columns(pdf[page - 1]))
            for l in lines if l["bold"] and 14 < l["size"] < 15 and len(l["text"]) > 3}


def main():
    a, b = pymupdf.open(sys.argv[1]), pymupdf.open(sys.argv[2])
    count = 0

    def report(*words):
        nonlocal count
        count += 1
        print(*words)

    flow = [(n + 1, side, lines) for n, page in enumerate(b) for side, lines in enumerate(columns(page)) if len(lines) > 1]
    names = "left", "right"
    for (p, s, now), (q, t, then) in zip(flow, flow[1:]):
        last, first = now[-1], then[0]
        if last["y"] > FOOT:
            report(f"p. {p} {names[s]}: reaches into the bottom margin: {last['text'][:50]}")
        if last["bold"] and last["size"] > 14:
            report(f"p. {p} {names[s]}: heading at the foot: {last['text'][:50]}")
        if q > p + 1:
            continue
        edge = 283.5 if s == 0 else 553.5
        runs_on = last["x1"] > edge - 8 and first["x0"] - (312 if t else 42.5) > 25 or last["x1"] > edge - 4
        starts_new = first["bold"] or first["size"] > 14
        if runs_on and not starts_new and last["text"].rstrip()[-1:] not in ".:!?”" and last["size"] < 13:
            if then[1]["y"] - first["y"] > 16:
                report(f"p. {q} {names[t]}: single line at the top: {first['text'][:50]}")
            if last["y"] - now[-2]["y"] > 16:
                report(f"p. {p} {names[s]}: single line at the foot: {last['text'][:50]}")
    places_a, places_b = {}, {}
    for m, n in pairs(a, b):
        for name, side in headings(a, m).items():
            places_a.setdefault(name, []).append((m, side))
        for name, side in headings(b, n).items():
            places_b.setdefault(name, []).append((n, side))
    for name, places in places_a.items():
        other = places_b.get(name, [])
        for i, (x, y) in enumerate(zip(places, other)):
            if x != y:
                report(f"heading {name[:40]!r}: p. {x[0]} {names[x[1]]} in LaTeX, p. {y[0]} {names[y[1]]} now")
                break
        if len(other) != len(places):
            report(f"heading {name[:40]!r}: {len(places)} times in LaTeX, {len(other)} times now")
    return count > 0


if __name__ == "__main__":
    sys.exit(main())
