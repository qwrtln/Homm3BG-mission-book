#!/usr/bin/env python3
"""Finds bold lines and headings left at the foot of a column, away from their text:

  stranded.py <book.pdf>...      (exit code 1 if there are any)

Map captions and page 57 (numbers under example pictures) are not such lines.
"""
import sys
import pymupdf

found = False
for name in sys.argv[1:]:
    for number, page in enumerate(pymupdf.open(name), 1):
        for left in (True, False):
            lines = [
                line for block in page.get_text("dict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE)["blocks"] for line in block.get("lines", [])
                if (line["bbox"][0] < 290) == left and 60 < line["bbox"][1] < 795 and "".join(s["text"] for s in line["spans"]).strip()
            ]
            if not lines:
                continue
            last = max(line["bbox"][1] for line in lines)
            spans = [s for line in lines if line["bbox"][1] > last - 4 for s in line["spans"] if s["text"].strip()]
            text = "".join(s["text"] for s in spans)
            if last > 640 and spans[0]["color"] == 0 and all("Bold" in s["font"] for s in spans) and any(c.islower() for c in text):
                found = True
                print(f"{name} p. {number} {'left' if left else 'right'}: {text}")
sys.exit(found)
