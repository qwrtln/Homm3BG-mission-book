#!/usr/bin/env python3
"""Lists the lines of a PDF that end in a one-letter word, which Polish and Czech do not allow.

  short_words.py <pl|cs> <book.pdf>...

lib/book.typ keeps such a word with the next one. It can't see the space before a glyph, a link,
bold or italic: a line listed here needs a ~ there. The exit code is 1 if a line is left.
"""
import re, sys
import pymupdf

WORDS = {"pl": "aiouwz", "cs": "aikosuvz"}


def lines(page):
    """The lines of text: pieces at the same height in one block of text, from left to right."""
    for block in page.get_text("dict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE)["blocks"]:
        rows = []
        for line in block.get("lines", []):
            text = "".join(s["text"] for s in line["spans"])
            if not text.strip():
                continue
            x0, y0, x1, y1 = line["bbox"]
            row = next((r for r in rows if abs(r[0] - y1) < 3 and -3 < x0 - r[1] < 40), None)
            if row:
                row[1:] = [x1, row[2] + " " + text]
            else:
                rows.append([y1, x1, text])
        yield from rows


def main(language, *files):
    end = re.compile(rf"(?:^|[^\w.])([{WORDS[language]}{WORDS[language].upper()}])\s*$")
    count = 0
    for file in files:
        for page in pymupdf.open(file):
            pictures = [pymupdf.Rect(d["rect"]) for d in page.get_drawings() if d["rect"].width < 40 and d["rect"].height < 40]
            for bottom, right, text in lines(page):
                # Subtitles are set with spaces between their letters; a table can hold a letter alone.
                if not end.search(text) or len(max(text.split(), key=len)) < 4:
                    continue
                # A glyph may stand between the word and the end of the line.
                if any(right - 2 < p.x0 < right + 12 and p.y0 - 3 < bottom - 4 < p.y1 + 3 for p in pictures):
                    continue
                count += 1
                print(f"{file} p. {page.number + 1}: {text.strip()[-60:]}")
    print(f"{count} lines end in a one-letter word")
    return count > 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
