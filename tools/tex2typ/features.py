#!/usr/bin/env python3
"""Checks that a Typst PDF does what the LaTeX PDF does besides looking the same.

  features.py <latex.pdf> <typst.pdf>

Title of the document, bookmarks, links to web addresses, links inside the document, and text
that can be searched and copied. The exit code is 1 if something is missing.
"""
import collections, re, sys, unicodedata
import pymupdf

from compare import plain

def web(doc):
    return collections.Counter(re.sub(r"\\", "", l["uri"]).rstrip("/") for p in doc for l in p.get_links() if l.get("uri"))

def inside(doc):
    """The page a link stands on and the page it leads to. Footnote marks are left out: in LaTeX many of
    them lead to a wrong page. The number of a page moves by one after the Russian Competitive Play."""
    found = set()
    for page in doc:
        for link in page.get_links():
            if link["kind"] in (pymupdf.LINK_GOTO, pymupdf.LINK_NAMED) and link.get("page", -1) >= 0:
                mark = page.get_textbox(link["from"]).strip()
                if page.number < 3 or not re.fullmatch(r"\W*\d{0,2}\W*", mark):
                    found.add((page.number + 1, link["page"] + 1))
    return found

def main(old, new):
    a, b = pymupdf.open(old), pymupdf.open(new)
    bad = []
    if not b.metadata["title"]:
        bad.append("no document title")
    toc = [[(level, plain(t).strip()) for level, t, _ in d.get_toc()] for d in (a, b)]
    if [t for _, t in toc[0]] != [t for _, t in toc[1]]:
        bad.append(f"bookmarks: only in LaTeX {[t for t in toc[0] if t not in toc[1]]}, only in Typst {[t for t in toc[1] if t not in toc[0]]}")
    lost = set(web(a)) - set(web(b))
    if lost:
        bad.append(f"web addresses only in LaTeX: {sorted(lost)}")
    lost = inside(a) - inside(b)
    lost = {(p, q) for p, q in lost if len(a) == len(b) or (p, q - 1) not in inside(b)}
    # Broken in LaTeX: a target it cannot find is taken to be the last page, and footnote marks
    # inside tables lead to the page of another note, or to their own page.
    lost = {(p, q) for p, q in lost if not (p > 3 and (q == len(a) or q in (p, p - 1)))}
    if lost:
        bad.append(f"links inside the document only in LaTeX (from page, to page): {sorted(lost)}")
    text = "".join(p.get_text(flags=pymupdf.TEXT_PRESERVE_WHITESPACE) for p in b)  # splits ligatures
    raw = "".join(p.get_text(flags=pymupdf.TEXT_PRESERVE_WHITESPACE | pymupdf.TEXT_PRESERVE_LIGATURES) for p in b)
    if "\ufffd" in raw:
        bad.append(f"{raw.count(chr(0xfffd))} characters that cannot be copied")
    if raw != unicodedata.normalize("NFC", raw):
        bad.append("accents stored apart from their letters")
    letters = collections.Counter(c for c in text if c.isalpha() and ord(c) > 127)
    print(f"{new}: title '{b.metadata['title']}', language {b.xref_get_key(b.pdf_catalog(), 'Lang')[1]}, {len(toc[1])} bookmarks, "
          f"{sum(web(b).values())} web links, {len(inside(b))} links inside, {sum(letters.values())} letters beyond a-z, "
          f"'ffi' {text.count('ffi')} and 'ffl' {text.count('ffl')} times")
    for line in bad:
        print("  " + line)
    return bool(bad)

if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:3]))
