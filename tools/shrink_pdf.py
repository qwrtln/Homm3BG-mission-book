#!/usr/bin/env python3
"""Makes a PDF from Typst smaller by storing its pictures as JPEG.

  shrink_pdf.py <input.pdf> <output.pdf> [quality]

A picture with more than 300 pixels per inch on the page is also scaled down to 300.
Text, links, bookmarks, drawings and the transparency of pictures stay as they are.
"""
import concurrent.futures
import os
import sys

import pymupdf

DPI = 300
QUALITY = 90
SMALL = 4096  # bytes; pictures below this are not worth it


def printed_sizes(doc):
    """The largest width in inches at which each picture is printed."""
    sizes = {}
    for page in doc:
        for image in page.get_image_info(xrefs=True):
            a, b, *_ = image["transform"]
            sizes[image["xref"]] = max(sizes.get(image["xref"], 0), (a * a + b * b) ** 0.5 / 72)
    return sizes


def to_jpeg(job):
    xref, samples, width, height, channels, wanted, quality = job
    space = pymupdf.csRGB if channels == 3 else pymupdf.csGRAY
    picture = pymupdf.Pixmap(space, width, height, samples, False)
    if wanted < width:
        picture = pymupdf.Pixmap(picture, wanted, max(1, round(height * wanted / width)), None)
    return xref, picture.width, picture.height, picture.tobytes("jpeg", jpg_quality=quality)


def jobs(doc, quality):
    sizes = printed_sizes(doc)
    for xref in range(1, doc.xref_length()):
        if not doc.xref_is_image(xref):
            continue
        key = {k: doc.xref_get_key(xref, k)[1] for k in ("Width", "Height", "BitsPerComponent", "Filter", "ColorSpace", "Mask")}
        # A plain /DeviceGray picture is the transparency of another one: a JPEG would blur its edge.
        if key["Filter"] != "/FlateDecode" or key["ColorSpace"] == "/DeviceGray" or key["BitsPerComponent"] != "8" or key["Mask"] != "null":
            continue
        if len(doc.xref_stream_raw(xref)) < SMALL:
            continue
        width, height = int(key["Width"]), int(key["Height"])
        samples = doc.xref_stream(xref)
        channels = len(samples) // (width * height)
        if channels not in (1, 3) or len(samples) != width * height * channels:
            continue
        wanted = round(sizes[xref] * DPI) if sizes.get(xref) else width
        yield xref, samples, width, height, channels, wanted if wanted * 1.1 < width else width, quality


def main(source, target, quality=QUALITY):
    doc = pymupdf.open(source)
    # A few at a time, so that the open pictures of a whole book do not fill the memory.
    with concurrent.futures.ProcessPoolExecutor(min(8, os.cpu_count() or 1)) as pool:
        for xref, width, height, jpeg in pool.map(to_jpeg, jobs(doc, int(quality))):
            if len(jpeg) >= len(doc.xref_stream_raw(xref)):
                continue
            doc.update_stream(xref, jpeg, compress=False)
            for key, value in (("Filter", "/DCTDecode"), ("DecodeParms", "null"), ("Width", str(width)), ("Height", str(height))):
                doc.xref_set_key(xref, key, value)
    with pymupdf.open(source) as original:
        if any(a.get_text() != b.get_text() for a, b in zip(original, doc)):
            sys.exit(f"{source}: the text changed, so no smaller file was written")
    doc.save(target, garbage=3, deflate=True, use_objstms=1)
    before, after = (os.path.getsize(f) / 1e6 for f in (source, target))
    print(f"{target}: {before:.1f} MB -> {after:.1f} MB")


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    main(*sys.argv[1:])
