#!/usr/bin/env python3
"""Checks that the pages of single-Scenario PDFs look like their pages in the book.

  same_as_book.py <folder with the PDFs from singles.sh> <folder with main.pdf, pl.pdf, ..., drafts.pdf>

The page number at the foot differs and is left out. Every other difference is printed. References to
a Scenario that is not in the PDF are plain text there, golden in the book; such pages are named too.
"""
import concurrent.futures, pathlib, sys
import pymupdf

def look(page):
    r = page.rect
    return page.get_pixmap(dpi=50, clip=pymupdf.Rect(0, 0, r.width, r.height - 78)).samples

def check(job):
    single, book = job
    a, b = pymupdf.open(single), pymupdf.open(book)
    title = a[0].get_text().strip()
    words = "".join(a[0].get_text().split())
    start = next((i for i, p in enumerate(b) if "".join(p.get_text().split())[:200] == words[:200]), None)
    if start is None:
        return [f"{single.name}: not found in {book.name}"]
    out = []
    for i in range(len(a) - 1):  # the last page is the feedback page
        n = sum(abs(p - q) > 40 for p, q in zip(look(a[i]), look(b[start + i])))
        if n > 5:
            out.append(f"{single.name} p. {i + 1}: differs from p. {start + i + 1} of the book ({n})")
    return out

if __name__ == "__main__":
    singles, books = map(pathlib.Path, sys.argv[1:3])
    jobs = []
    for line in (singles / "jobs.txt").read_text().split("\n"):
        if line:
            file, language, _, book = line.split()
            whole = "drafts" if "drafts" in book else {"en": "main"}.get(language, language)
            jobs.append((singles / f"{pathlib.Path(file).stem}-{language}.pdf", books / f"{whole}.pdf"))
    with concurrent.futures.ProcessPoolExecutor(6) as pool:
        found = [line for lines in pool.map(check, jobs) for line in lines]
    print("\n".join(found))
    print(f"{len(jobs)} PDFs, {len(found)} pages differ")
    sys.exit(bool(found))
