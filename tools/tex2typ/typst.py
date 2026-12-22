"""Writes a Typst scenario from the events of latex.py."""

import json
import pathlib
import re

from latex import Inline, events, label_text, slug, tikz_nodes, unwrap

PAPER_WIDTH = 21.0
TEXT_WIDTH = 18.0


def asset(path):
    path = path.replace("\\_assets/", "").replace("assets/", "").lstrip("\\")
    return path.replace("qr/", "qr-codes/")


def number(value):
    return f"{value:.2f}".rstrip("0").rstrip(".")


def width_of(options):
    """`width=0.5\\linewidth` as a Typst length, or None when only the PDF knows."""
    text = ",".join(options) if isinstance(options, list) else options
    m = re.search(r"(?:width=|^)\s*(-?[\d.]*)\s*\\(linewidth|textwidth|columnwidth|paperwidth)", text)
    if m:
        factor = float(m.group(1) or 1)
        if m.group(2) == "paperwidth":
            return number(factor * PAPER_WIDTH) + "cm"
        return number(factor * 100) + "%"
    m = re.search(r"width=\s*([\d.]+(?:cm|mm|pt|em))", text)
    return m.group(1) if m else None


class Pictures:
    """Finds where the pictures of a LaTeX-built PDF ended up."""

    def __init__(self, pdf, assets):
        self.found = {}
        if not pdf:
            return
        import pymupdf
        from PIL import Image

        Image.MAX_IMAGE_PIXELS = None
        self.assets, self.open = assets, Image.open
        # Reading a whole book takes a while, so the positions are kept next to the PDF.
        pdf = pathlib.Path(pdf)
        cache = pdf.with_suffix(".pictures.json")
        if cache.exists() and cache.stat().st_mtime > pdf.stat().st_mtime:
            entries = json.loads(cache.read_text())
        else:
            entries = [
                [info["width"], info["height"], [v / 72 * 2.54 for v in info["bbox"]]]
                for page in pymupdf.open(pdf)
                for info in page.get_image_info()
            ]
            cache.write_text(json.dumps(entries))
        for width, height, bbox in entries:
            self.found.setdefault((width, height), []).append(bbox)

    def box(self, path):
        """[x0, y0, x1, y1] in cm, or None."""
        if not self.found:
            return None
        try:
            with self.open(self.assets / path) as image:
                boxes = self.found.get(image.size)
        except OSError:
            return None
        return boxes[0] if boxes else None


class Writer:
    def __init__(self, inline, pictures, title_slug=None):
        self.inline = inline
        self.pictures = pictures
        self.lines = []
        self.level = 0
        self.plain = False
        self.target = None
        self.title_slug = title_slug

    def text(self, tex):
        return self.inline.convert(tex)

    def put(self, block, tight=False):
        if self.lines and self.lines[-1].endswith("#columns(2)["):
            tight = True
        pad = "  " * self.level
        block = "\n".join(pad + line if line else line for line in block.split("\n"))
        if self.lines and not tight:
            self.lines.append("")
        self.lines.append(block)

    def caption(self, tex):
        text, _ = unwrap(tex, {"textbf", "footnotesize", "MakeUppercase", "large"})
        return self.text(text)

    def image(self, event):
        _, options, path, opacity, mirrored = event
        path = asset(path)
        width = width_of(options)
        if path.startswith("maps/"):
            return f'map("{path[5:]}", width: {width or "100%"}', True
        extra = f", opacity: {number(float(opacity) * 100)}%" if opacity else ""
        call = f'picture("{path}", width: {width or "100%"}{extra})'
        if event[0] == "framed":
            call = f"framed({call})"
        if mirrored:
            call = f"scale(x: -100%, {call})"
        return call, False

    def write(self, stream):
        previous = None
        i = 0
        while i < len(stream):
            event = stream[i]
            kind = event[0]
            if kind in ("par", "item", "item-plain"):
                _, depth, environment, tex = event
                text = self.text(tex)
                if text:
                    if kind == "item":
                        mark = "+ " if environment == "enumerate" else "- "
                        pad = "  " * (depth - 1)
                        body = text.replace("\n", "\n" + pad + "  ")
                        self.put(pad + mark + body, tight=previous in ("item", "lead"))
                    elif depth:
                        pad = "  " * depth
                        self.put(pad + text.replace("\n", "\n" + pad))
                    else:
                        self.put(text)
                    # A list that directly follows its lead-in line stays next to it.
                    follows = i + 1 < len(stream) and stream[i + 1][0] == "item"
                    previous = "item" if kind == "item" else ("lead" if follows else kind)
                    i += 1
                    continue
            elif kind == "heading":
                _, level, upper, tex = event
                if not upper and level == 2:
                    self.plain = True
                self.put("=" * level + " " + self.text(tex).replace("\n", " "))
            elif kind == "break":
                following = [e[0] for e in stream[i + 1 :] if e[0] != "space"]
                if event[1] == "columnbreak":
                    if following and following[0] != "end":
                        self.put("#colbreak()")
                else:
                    self.put("#colbreak()" if self.level else "#pagebreak()")
            elif kind == "space":
                amount = event[1]
                if amount == "vfill" or "\\fill" in amount:
                    if not (i + 1 < len(stream) and stream[i + 1][0] == "break"):
                        self.put("#v(1fr)")
                elif amount not in ("medskip", "bigskip", "bigbreak", "smallskip"):
                    m = re.fullmatch(r"(-?[\d.]*)\s*(\\baselineskip|em|cm|pt)", amount.strip())
                    if m:
                        size, unit = float(m.group(1) or 1), m.group(2)
                        if unit == "\\baselineskip":
                            size, unit = size * 14.446, "pt"
                        self.put(f"#v({number(size)}{unit})")
            elif kind == "campaign":
                self.campaign = self.text(event[1])
            elif kind == "scenario":
                self.scenario(event)
            elif kind in ("addsection", "addscenariogroup"):
                title, image = event[1]
                self.put(
                    f'#chapter(title: [{self.text(title)}], image: "{asset(image)}") <{slug(title)}>'
                )
            elif kind == "begin":
                environment = event[1]
                if environment.startswith("multicols"):
                    self.put("#columns(" + event[2][0] + ")[")
                    self.level += 1
                elif environment in ("center", "figure"):
                    i = self.center(stream, i)
            elif kind == "end":
                if event[1].startswith("multicols"):
                    while self.lines and self.lines[-1].strip() in ("#colbreak()", "#v(1fr)", ""):
                        self.lines.pop()
                    self.level = max(0, self.level - 1)
                    self.put("]", tight=True)
            elif kind in ("image", "framed"):
                call, is_map = self.image(event)
                caption = ""
                if is_map and i + 1 < len(stream) and stream[i + 1][0] == "caption":
                    i += 1
                    caption = f", caption: [{self.caption(stream[i][1])}]"
                self.put(f"#{call}{caption})" if is_map else f"#{call}")
            elif kind == "caption":
                self.put(f"#caption[{self.caption(event[1])}]")
            elif kind == "target":
                self.target = slug(event[1])
                i += 1
                continue
            elif kind == "footnotetext":
                self.put(f"#marked-note[1][{self.text(event[1])}]")
            elif kind == "table":
                self.table(event)
            elif kind == "tikz":
                self.tikz(event)
            if self.target and kind in ("table", "image", "heading"):
                self.lines[-1] += f" <{self.target}>"
                self.target = None
            previous = kind
            i += 1
        return "\n".join(self.lines) + "\n"

    def center(self, stream, i):
        """A centred picture, possibly with a caption."""
        environment = stream[i][1]
        stop = i + 1
        while stop < len(stream) and stream[stop] != ("end", environment):
            stop += 1
        inside = [e for e in stream[i + 1 : stop] if e[0] not in ("begin", "end")]
        if any(e[0] not in ("image", "framed", "caption", "space") for e in inside):
            return i
        j = 0
        while j < len(inside):
            event = inside[j]
            if event[0] in ("image", "framed"):
                call, is_map = self.image(event)
                if is_map:
                    caption = ""
                    rest = [e for e in inside[j + 1 :] if e[0] != "space"]
                    if rest and rest[0][0] == "caption":
                        caption = f", caption: [{self.caption(rest[0][1])}]"
                        inside.remove(rest[0])
                    self.put(f"#{call}{caption})")
                else:
                    self.put(f"#align(center, {call})")
            elif event[0] == "space" and ("fill" in event[1]):
                self.put("#v(1fr)")
            j += 1
        return stop

    def scenario(self, event):
        _, leading, (lines, kind, title, image), trailing = event
        parts = [f"type: [{self.text(kind)}]", f"title: [{self.text(title)}]", f'image: "{asset(image)}"']
        if lines != "1":
            parts.append(f"lines: {lines}")
        if trailing and trailing[0]:
            parts.append(f'rating: "{trailing[0]}"')
        if len(trailing) > 1 and trailing[1] != "0pt":
            parts.append(f"shift: {trailing[1]}")
        if getattr(self, "campaign", None):
            parts.append(f"campaign: [{self.campaign}]")
        body = "".join(f"  {part},\n" for part in parts)
        self.put(f"#scenario(\n{body}) <{self.title_slug or slug(title)}>")

    def table(self, event):
        _, name, _, inside = event
        title, spec, rows = "", "", []
        for e in inside:
            if e[0] == "par" and not title:
                title, _ = unwrap(re.sub(r"\\\\", "", e[3]), {"textbf"})
            elif e[0] == "table-body":
                spec, rows = e[1], e[2]
        cell_text = Inline(self.inline.lang, self.inline.links, in_table=True)
        count = max((len(row) for row in rows), default=1)
        fixed = re.findall(r"p\{([\d.]+)\\linewidth\}|(X)|p\{([\d.]+)em\}", spec)
        columns = [f"{number(float(a) * 100)}%" if a else (f"{c}em" if c else "1fr") for a, x, c in fixed][:count]
        columns += ["1fr"] * (count - len(columns))
        out = ["#game-table("]
        if title:
            out.append(f"  title: [{self.text(title)}],")
        if name.endswith("multicol"):
            out.append("  narrow: true,")
        out.append(f"  columns: ({', '.join(columns)})," if count > 1 else f"  columns: {columns[0]},")
        header = None
        if rows and all(k in ("empty", "darkcell") for k, _, _ in rows[0]) and count > 1:
            header = rows.pop(0)
            cells = ", ".join(f"[{cell_text.convert(self.strip_bold(t))}]" for _, _, t in header)
            out.append(f"  header: ({cells})," if len(header) > 1 else f"  header: {cells},")
        heights = [next((h for _, h, _ in row if h), "0.9") for row in rows]
        same = len(set(heights)) == 1
        out.append(f"  heights: {heights[0]}cm," if same and heights else "  heights: (" + ", ".join(h + "cm" for h in heights) + "),")
        if rows and all(row[0][0] != "darkcell" for row in rows):
            out.append("  dark-column: false,")
        if any(k.endswith("left") for row in rows for k, _, _ in row):
            out.append("  align-cells: left,")
        for row in rows:
            cells = [
                "[" + re.sub(r"\s+", " ", cell_text.convert(self.strip_bold(t) if k.startswith("dark") else t)) + "]"
                for k, _, t in row
            ]
            line = "  " + ", ".join(cells) + ","
            out.append(line if len(line) < 110 else "  " + ",\n    ".join(cells) + ",")
        self.put("\n".join(out) + "\n)")

    @staticmethod
    def strip_bold(tex):
        text = re.sub(r"\\raisebox\{[^}]*\}\s*\{\s*\}", "", tex).strip()
        text = re.sub(r"\\textbf\{([^{}]*)\}", r"\1", text)
        return text

    def tikz(self, event):
        nodes = tikz_nodes(event[2])
        maps, others = [], []
        for node in nodes:
            if "image" in node:
                path = asset(node["image"])
                box = self.pictures.box(path)
                node.update(path=path, box=box, labels=[])
                (maps if path.startswith("maps/") else others).append(node)
        for node in nodes:
            text = node.get("text") or node.get("caption")
            if not text or not maps:
                continue
            x, y = node["x"] or 0, node["y"] or 0
            home = min(maps, key=lambda m: abs((m["x"] or 0) - x) + abs((m["y"] or 0) - y))
            content, facts = label_text(text)
            if home["box"]:
                x0, y0, x1, y1 = home["box"]
                w, h = x1 - x0, y1 - y0
            else:
                w = h = 10
            if "current bounding box" in event[2] or "relcoords" in event[2] or 0 < x <= 1 and 0 < y <= 1:
                left, top = x, 1 - y
            else:
                left = 0.5 + (x - (home["x"] or 0)) / w
                top = 0.5 - (y - (home["y"] or 0)) / h
            place = f"{number(left * 100)}%, {number(top * 100)}%"
            if facts.get("color"):
                color = Inline("en").convert("\\textcolor{%s}{x}" % facts["color"]).split("(")[1].split(")")[0]
                extra = "" if color == "dark-red" else f", color: {color}"
                home["labels"].append(f"#label({place}{extra})[{self.text(content)}]")
            else:
                home["labels"].append(f"#caption-at({place})[{self.text(content)}]")
        for node in others + maps:
            box = node["box"]
            opacity = re.search(r"opacity=([\d.]+)", node["options"])
            if box:
                x0, y0, x1, y1 = box
                width, x, y = (number(v) + "cm" for v in (x1 - x0, (x0 + x1) / 2, (y0 + y1) / 2))
            else:
                width, x, y = width_of(node["image-options"]) or "10cm", "50%", "50%"
            if node["path"].startswith("maps/"):
                head = f'#map("{node["path"][5:]}", width: {width}, at: ({x}, {y}))'
                self.put(head + ("[\n  " + "\n  ".join(node["labels"]) + "\n]" if node["labels"] else ""))
            elif opacity:
                value = number(float(opacity.group(1)) * 100)
                self.put(f'#backdrop("{node["path"]}", x: {x}, y: {y}, width: {width}, opacity: {value}%)')
            else:
                self.put(f'#on-page(x: {x}, y: {y}, picture("{node["path"]}", width: {width}))')


def strings(stream, inline):
    """Every translatable string of a source, in order."""
    out = []
    plain = Writer(inline, Pictures(None, None))
    for event in stream:
        kind = event[0]
        if kind in ("par", "item", "item-plain"):
            out.append(inline.convert(event[3]))
        elif kind == "heading":
            out.append(inline.convert(event[3]))
        elif kind == "scenario":
            out += [inline.convert(event[2][1]), inline.convert(event[2][2])]
        elif kind in ("addsection", "addscenariogroup"):
            out.append(inline.convert(event[1][0]))
        elif kind == "campaign":
            out.append(inline.convert(event[1]))
        elif kind == "caption":
            out.append(plain.caption(event[1]))
        elif kind == "footnotetext":
            out.append(inline.convert(event[1]))
        elif kind == "table":
            cell = Inline(inline.lang, inline.links, in_table=True)
            for e in event[3]:
                if e[0] == "par":
                    title, _ = unwrap(re.sub(r"\\\\", "", e[3]), {"textbf"})
                    out.append(inline.convert(title))
                elif e[0] == "table-body":
                    for row in e[2]:
                        out += [cell.convert(Writer.strip_bold(t) if k.startswith("dark") else t) for k, _, t in row if k != "empty"]
                elif e[0] in ("item", "caption"):
                    out.append(inline.convert(e[-1]))
        elif kind == "table-body":
            for row in event[2]:
                out += [inline.convert(t) for k, _, t in row if k != "empty"]
        elif kind == "tikz":
            for node in tikz_nodes(event[2]):
                text = node.get("text") or node.get("caption")
                if text:
                    out.append(plain.text(label_text(text)[0]))
    return [re.sub(r"\s+", " ", s).strip() for s in out if s.strip()]
