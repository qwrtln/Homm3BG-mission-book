"""Compares on which pages the chapters and scenarios of two PDFs start, using their outlines.

    starts.py <latex.pdf> <typst.pdf>

Prints each entry whose number of pages differs. The exit code is 1 when anything differs."""

import sys

import pymupdf


def outline(path):
    document = pymupdf.open(path)
    entries = [(title.strip(), page) for _, title, page in document.get_toc()]
    return entries, len(document)


(old, old_count), (new, new_count) = outline(sys.argv[1]), outline(sys.argv[2])
bad = old_count != new_count
if len(old) != len(new):
    bad = True
    print(f"{len(old)} outline entries in LaTeX, {len(new)} in Typst")
for i, ((title, page), (_, new_page)) in enumerate(zip(old, new)):
    pages = (old[i + 1][1] if i + 1 < len(old) else old_count + 1) - page
    new_pages = (new[i + 1][1] if i + 1 < len(new) else new_count + 1) - new_page
    if pages != new_pages:
        bad = True
        print(f"{title}: from page {page}, {pages} pages in LaTeX, {new_pages} in Typst (from page {new_page})")
print(f"{old_count} pages in LaTeX, {new_count} in Typst")
sys.exit(bad)
