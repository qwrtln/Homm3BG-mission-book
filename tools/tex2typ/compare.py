#!/usr/bin/env python3
"""Compares a PDF built from the .typ files with the same PDF built with LaTeX.

  compare.py <latex.pdf> <typst.pdf> [--words]

It checks the number of pages, the page each Scenario starts on, the words of
every Scenario, and the pictures and glyphs of every page, and prints what differs.
Line breaks, hyphenation, ligatures and the order of columns are not differences.
"""
import collections, re, sys, unicodedata
import pymupdf

from typst import images_of

PAPER = {(1210, 859), (1701, 167), (1210, 1690)}

SAME = {"−": "-", "…": "...", "’": "'", "‘": "'", "“": '"', "”": '"', "„": '"', "«": '"', "»": '"',
        "▷": ">", "▹": ">", "LATEX": "LaTeX",
        "\xa0": " ", "\u202f": " ", "\u2009": " ", "\xad": "", "ﬁ": "fi", "ﬂ": "fl", "ﬀ": "ff", "ﬃ": "ffi", "ﬄ": "ffl"}

def plain(text):
    for a, b in SAME.items():
        text = text.replace(a, b)
    return unicodedata.normalize("NFC", text)

def letters(page):
    """The text of a page without spaces and hyphens, which line breaks change."""
    # The dots between a title and its page number in the table of contents go too.
    text = re.sub(r"(\s*\.){5,}", " ", page.get_text())
    # LaTeX writes the inner bullets of a list as a sign, Typst draws them.
    return re.sub(r"[\s\->]+", "", plain(text)).replace("LATEX", "LaTeX")

def styles(page):
    """The bold and the italic letters of a page."""
    found = collections.Counter()
    for block in page.get_text("dict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE)["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                style = "".join(name for name, sign in (("bold ", "Bold"), ("italic ", "Italic")) if sign in span["font"].replace("CMMIB", "BoldItalic").replace("CMMI", "Italic"))
                if style:
                    found.update(style + c for c in re.sub(r"[\W_]+", "", plain(span["text"])))
    return found

def pictures(page):
    """The pictures of a page by their size in pixels, without the paper and the page's lower edge."""
    # PyMuPDF leaves out faint pictures, and our own list leaves out the nested ones Typst writes.
    sizes = [(i["width"], i["height"]) for i in page.get_image_info()], [(w, h) for w, h, _ in images_of(page)]
    found = collections.Counter(sizes[0]) | collections.Counter(sizes[1])
    return collections.Counter({size: n for size, n in found.items() if size not in PAPER})

def words(pages):
    text = " ".join(plain(p.get_text(flags=pymupdf.TEXT_DEHYPHENATE | pymupdf.TEXT_PRESERVE_WHITESPACE)) for p in pages)
    return collections.Counter(re.findall(r"\w+|[^\w\s]", text))

def main(old, new, show):
    a, b = pymupdf.open(old), pymupdf.open(new)
    failed = 0
    def report(line):
        nonlocal failed
        failed += 1
        print("  " + line)
    if len(a) != len(b):
        report(f"pages: {len(a)} in LaTeX, {len(b)} in Typst")
    starts = [{title.strip(): page for _, title, page in d.get_toc()} for d in (a, b)]
    for title in starts[0]:
        if starts[0][title] != starts[1].get(title):
            report(f"'{title}' starts on page {starts[0][title]} in LaTeX, {starts[1].get(title)} in Typst")
    if starts[0]:
        cuts = sorted({1, *starts[0].values(), len(a) + 1})
    else:
        cuts = [1, len(a) + 1]
    for first, after in zip(cuts, cuts[1:]):
        pages = [list(d.pages(first - 1, min(after - 1, len(d)))) for d in (a, b)]
        for what, look in (("bold and italic letters", styles), ("pictures", pictures)):
            seen = [sum((look(p) for p in side), collections.Counter()) for side in pages]
            if seen[0] != seen[1]:
                lost, extra = seen[0] - seen[1], seen[1] - seen[0]
                report(f"pages {first}-{after - 1}: {what}: {sum(lost.values())} only in LaTeX, {sum(extra.values())} only in Typst")
                if show:
                    print("     ", dict(lost), dict(extra))
        chars = [collections.Counter("".join(letters(p) for p in side)) for side in pages]
        if chars[0] == chars[1]:
            continue
        lost, extra = chars[0] - chars[1], chars[1] - chars[0]
        report(f"pages {first}-{after - 1}: letters only in LaTeX {dict(lost)}, only in Typst {dict(extra)}")
        if show:
            w = [words(d.pages(first - 1, min(after - 1, len(d)))) for d in (a, b)]
            print("      words only in LaTeX:", " ".join((w[0] - w[1]).elements()))
            print("      words only in Typst:", " ".join((w[1] - w[0]).elements()))
    print(f"{'DIFFERS' if failed else 'same'}: {new}")
    return failed

if __name__ == "__main__":
    files = [x for x in sys.argv[1:] if not x.startswith("--")]
    sys.exit(bool(main(*files, "--words" in sys.argv)))
