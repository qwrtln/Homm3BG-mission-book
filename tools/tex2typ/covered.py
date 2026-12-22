#!/usr/bin/env python3
"""Finds text that a Scenario map or a framed picture covers:  covered.py <book.pdf>...

Only the visible part of a map counts, not the empty corners of its picture. Labels that belong
on a map are colored or bold, so only plain black words are looked at. Exit code 1 if any is covered.
"""
import sys
from pathlib import Path
import pymupdf

MAPS = {}
for file in (Path(__file__).parents[2] / "assets/maps").glob("*.png"):
    MAPS.setdefault(pymupdf.Pixmap(str(file)).irect[2:], file)

FRAMED = {pymupdf.Pixmap(str(f)).irect[2:] for f in (Path(__file__).parents[2] / "assets/art").glob("*.jpg")}


def covered(page):
    for info in page.get_image_info():
        frame = pymupdf.Rect(info["bbox"])
        if (info["width"], info["height"]) in FRAMED and 75 < frame.width < 300:
            for x0, y0, x1, y1, word, *_ in page.get_text("words"):
                if frame.contains(pymupdf.Point((x0 + x1) / 2, (y0 + y1) / 2)):
                    yield "a framed picture", word
        file = MAPS.get((info["width"], info["height"]))
        if not file or info["bbox"][2] - info["bbox"][0] < 75:
            continue
        box, picture = pymupdf.Rect(info["bbox"]), pymupdf.Pixmap(str(file))
        if not picture.alpha:
            continue
        for block in page.get_text("dict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE, clip=box + (-5, -5, 5, 5))["blocks"]:
            for line in block.get("lines", []):
                for span in line["spans"]:
                    if span["color"] != 0 or "Bold" in span["font"] or not span["text"].strip():
                        continue
                    x0, y0, x1, y1 = pymupdf.Rect(span["bbox"]) & box
                    hits = total = 0
                    x = x0
                    while x < x1:
                        for y in (span["origin"][1] - 5, span["origin"][1] - 1):
                            px = int((x - box.x0) / box.width * picture.width)
                            py = int((y - box.y0) / box.height * picture.height)
                            if 0 <= px < picture.width and 0 <= py < picture.height:
                                hits += picture.pixel(px, py)[-1] > 60
                        x += 3
                    if hits > 1:
                        yield file.name, span["text"].strip()


found = False
for name in sys.argv[1:]:
    for number, page in enumerate(pymupdf.open(name), 1):
        for file, text in covered(page):
            found = True
            print(f"{name} p. {number}: {file} covers '{text[:60]}'")
sys.exit(found)
