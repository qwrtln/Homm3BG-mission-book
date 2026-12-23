"""Reads the LaTeX that Mission Book scenarios are written in.

`events()` cuts a source into a flat list of structural events (paragraph, list
item, heading, table cell, map label...). `inline()` turns the text of one event
into Typst markup. The .tex and the .po converters both use these two functions,
so a string gets the same Typst form in both places.
"""

import re
import sys
import unicodedata

COLORS = {
    "darkcandyapplered": "dark-red",
    "cobalt": "cobalt",
    "deepskyblue": "sky-blue",
    "castlebg": "castle-blue",
    "infernobg": "inferno-red",
    "rampartbg": "rampart-green",
    "green!70!black": "green",
}
TIERS = ("bronze", "silver", "golden", "azure")
SIGNS = {
    "textasciitilde": "\\~", "textasciicircum": "^", "textbackslash": "\\\\", "LaTeX": "LaTeX",
    "ldots": "…", "dots": "…", "textellipsis": "…", "textendash": "–", "textemdash": "—",
    "infty": "∞", "rightarrow": "→", "textbar": "|", "textless": "\\<", "textgreater": ">",
}
ACCENTS = {"'": "\u0301", "`": "\u0300", '"': "\u0308", "^": "\u0302", "~": "\u0303", "=": "\u0304", ".": "\u0307",
           "v": "\u030c", "r": "\u030a", "c": "\u0327", "k": "\u0328", "H": "\u030b", "u": "\u0306"}
# Commands without text that need no place in the .typ file.
WITHOUT_TEXT = set("""tiny scriptsize footnotesize small normalsize large Large LARGE huge Huge bfseries itshape
    centering raggedright noindent par medskip bigskip smallskip bigbreak vfill hfill clearpage newpage pagebreak
    columnbreak phantomsection strut null protect relax left right quad qquad item begin end""".split())
SIZED_GLYPHS = {"movement_token_green": "12", "movement_token_red": "12"}


def strip_comments(tex):
    lines = []
    for line in tex.split("\n"):
        cut = re.search(r"(?<!\\)%", line)
        if cut:
            head = line[: cut.start()].rstrip()
            if not head:
                continue
            line = head
        lines.append(line)
    return "\n".join(lines)


def group(tex, pos, opening="{", closing="}"):
    """Return (content, end) of the bracket group that starts at pos."""
    depth = 0
    i = pos
    while i < len(tex):
        c = tex[i]
        if c == "\\":
            i += 2
            continue
        if c == opening:
            depth += 1
        elif c == closing:
            depth -= 1
            if depth == 0:
                return tex[pos + 1 : i], i + 1
        i += 1
    return tex[pos + 1 :], len(tex)


def arguments(tex, pos, count, optional=True):
    """Read [optional] and {mandatory} arguments. Returns (options, args, end)."""
    options, args = [], []
    while len(args) < count or (optional and pos < len(tex)):
        start = re.compile(r"\s*").match(tex, pos).end()
        if start < len(tex) and tex[start] == "[" and optional:
            if len(args) >= count and count:
                break
            text, pos = group(tex, start, "[", "]")
            options.append(text)
        elif start < len(tex) and tex[start] == "{" and len(args) < count:
            text, pos = group(tex, start)
            args.append(text)
        else:
            break
    return options, args, pos


def slug(title):
    title = re.sub(r"^\d+\.\s*", "", title)
    return re.sub(r"[^a-z0-9]+", "-", title.lower().replace("'", "")).strip("-")


class Inline:
    """Converts running text."""

    def __init__(self, lang="en", links=None, in_table=False):
        self.lang = lang
        self.links = links or {}
        self.in_table = in_table
        self.reported = set()

    def convert(self, tex):
        out = self._run(tex, bold=False, italic=False)
        out = re.sub(r"[ \t]+", " ", out)
        out = re.sub(r" ?\n ?", "\n", out).strip()
        out = re.sub(r"( \\ )+$", "", out)
        out = re.sub(r"( \\)+$", "", out)
        out = re.sub(r"(?<=\d) (?=:[a-z][a-z0-9_-]*:)", "~", out)
        # Characters that would start a list or a heading at the start of a line.
        out = re.sub(r"(?m)^([+\-=/])(?=\s)", r"\\\1", out)
        out = re.sub(r"(?m)^(\d+)\.(?=\s)", r"\1\\.", out)
        return out

    def _styled(self, mark, name, body, out, tex, end):
        lead = body[: len(body) - len(body.lstrip())]
        tail = body[len(body.rstrip()) :]
        body = body.strip()
        if not body:
            return lead + tail
        before = out[-1] if out else ""
        after = tex[end] if end < len(tex) else ""
        glued = (before.isalnum() and not lead) or (after.isalnum() and not tail)
        if glued or "\n\n" in body:
            text = f"{lead}#{name}[{body}]"
            return text + (";" if after in "([" and after else "") + tail
        return f"{lead}{mark}{body}{mark}{tail}"

    def _run(self, tex, bold, italic):
        out = ""
        i = 0
        n = len(tex)
        while i < n:
            c = tex[i]
            if c == "\\":
                m = re.compile(r"\\([a-zA-Z@]+\*?|.|\n)", re.S).match(tex, i)
                if not m:
                    i += 1
                    continue
                piece, i = self._command(m.group(1), tex, m.end(), out, bold, italic)
                out += piece
                continue
            if c == "{":
                body, i = group(tex, i)
                small = re.match(r"\s*\\scriptsize\b\s*", body)
                text = self._run(body[small.end() :] if small else body, bold, italic)
                out += f"#text(size: 8pt)[{text}]" if small else text
                continue
            if c == "}":
                i += 1
                continue
            if c == "$":
                end = tex.find("$", i + 1)
                if end < 0:
                    end = n
                out += self._math(tex[i + 1 : end], italic, out[-1:], tex[end + 1 : end + 2])
                i = end + 1
                continue
            two = tex[i : i + 2]
            if two == "``":
                out += '"' if self.lang == "en" else "“"
                i += 2
                continue
            if two == "''":
                out += '"' if self.lang == "en" else "”"
                i += 2
                continue
            if two == ",,":
                out += "„"
                i += 2
                continue
            if two == "<<":
                out += "«"
                i += 2
                continue
            if two == ">>":
                out += "»"
                i += 2
                continue
            if c == "`":
                out += "‘"
            elif c == '"':
                out += "”"
            elif c == "*":
                out += "\\*"
            elif c == "_":
                out += "\\_"
            elif c == "#":
                out += "\\#"
            elif c in "@<":
                out += "\\" + c
            elif c == "/" and out.endswith("/"):
                out += "\\/"
            else:
                out += c
            i += 1
        return out

    def _accent(self, name, tex, i):
        m = re.match(r"\s*\{?(\w)\}?", tex[i:]) if tex[i:].lstrip()[:1] == "{" else re.match(r"\s*(\w)", tex[i:])
        return unicodedata.normalize("NFC", m[1] + ACCENTS[name]), i + m.end()

    def _math(self, tex, italic, previous="", following=""):
        tex = tex.strip()
        tex = re.sub(r"\\textbf\{(.*?)\}", r"\1", tex)
        tex = tex.replace("\\times", "×").replace("\\infty", "∞").replace("\\rightarrow", "→")
        tex = re.sub(r"(^|(?<=[(/ ]))-", "−", tex)
        tex = re.sub(r"\s*([×=])\s*", r" \1 ", tex)
        tex = re.sub(r"\s+", " ", tex).strip()
        tex = re.sub(r"\s*\+\s*(?=\w+\))", " + ", tex)

        bold = re.fullmatch(r"(.*?)\\boldsymbol\{(.*)\}(.*)", tex)
        if bold:
            return bold[1] + "*" + self._math(bold[2], italic) + "*" + bold[3]

        def variable(m):
            before = tex[m.start() - 1] if m.start() else previous
            after = tex[m.end()] if m.end() < len(tex) else following
            return f"#emph[{m.group(0)}]" if before.isalnum() or after.isalnum() else f"_{m.group(0)}_"

        return tex if italic else re.sub(r"(?<![a-zA-Z])[A-Z](?![a-zA-Z])", variable, tex)

    def _call(self, text, tex, end):
        after = tex[end : end + 2]
        if after[:1] in ("(", "[") or re.match(r"\.\w", after):
            return text + ";"
        return text

    def _command(self, name, tex, i, out, bold, italic):
        run = lambda body, b=bold, t=italic: self._run(body, b, t)
        if len(name) == 1 and not name.isalpha():
            if name in "^~" and tex.startswith("{}", i):
                return ("^" if name == "^" else "\\~"), i + 2
            if name in ACCENTS and re.match(r"\s*(\{\w\}|\w)", tex[i:]):
                return self._accent(name, tex, i)
            if name in "%&{}":
                return name, i
            if name in "#$_":
                return "\\" + name, i
            if name == ",":
                return "~", i
            if name in " \n":
                return " ", i
            if name == "\\":
                _, _, i = arguments(tex, i, 0) if tex[i : i + 1] == "[" else (0, 0, i)
                return " \\ ", i
            return "", i
        if name == "begin" and tex.startswith("{tabular}", i):
            # A small table inside a cell: its columns are joined with commas.
            _, _, start = arguments(tex, i, 2, optional=False)
            stop = tex.find("\\end{tabular}", start)
            rows = [split_top(row, "&") for row in split_top(tex[start:stop], "\\\\")]
            rows = [", ".join(run(cell).strip() for cell in row) for row in rows if "".join(row).strip()]
            return " \\ ".join(rows), stop + len("\\end{tabular}")
        if name in ("linebreak", "newline"):
            return " \\ ", i
        if name in ("textbf", "textit", "emph"):
            _, (body,), i = arguments(tex, i, 1, optional=False)
            if name == "textbf":
                text = run(body, True, italic)
                return (text if bold else self._styled("*", "strong", text, out, tex, i)), i
            text = run(body, bold, True)
            return (text if italic else self._styled("_", "emph", text, out, tex, i)), i
        if name == "svg":
            options, args, i = arguments(tex, i, 1)
            glyph = args[0]
            size = options[0] if options else "10"
            usual = "12" if self.in_table and glyph in TIERS else SIZED_GLYPHS.get(glyph, "10")
            if size == usual or (self.in_table and size in ("10", "12")):
                return f":{glyph}:", i
            return f":{glyph}-{size}:", i
        if name == "nth":
            _, (number,), i = arguments(tex, i, 1, optional=False)
            value = int(number)
            suffix = "th" if value % 100 in (11, 12, 13) else {1: "st", 2: "nd", 3: "rd"}.get(value % 10, "th")
            return number + suffix, i
        if name == "textsuperscript":
            _, (body,), i = arguments(tex, i, 1, optional=False)
            return self._call(f"#super[{run(body)}]", tex, i), i
        if name == "textcolor":
            _, (color, body), i = arguments(tex, i, 2, optional=False)
            return self._call(f"#text({COLORS.get(color, color)})[{run(body).strip()}]", tex, i), i
        if name in ("href", "hrefwithoutfootnote"):
            _, (url, body), i = arguments(tex, i, 2, optional=False)
            if url.startswith("\\"):
                url = url[1:]
                target = {"repourl": "repository-url", "discordurl": "discord-url", "formurl": "form-url"}[url]
            else:
                target = f'"{url}"'
            return self._call(f"#link({target})[{run(body)}]", tex, i), i
        if name == "pagelink":
            _, (target, body), i = arguments(tex, i, 2, optional=False)
            return self._call(f"#link(<{self.links.get(target, slug(target))}>)[{run(body)}]", tex, i), i
        if name == "footnote":
            _, (body,), i = arguments(tex, i, 1, optional=False)
            return self._call(f"#footnote[{run(body)}]", tex, i), i
        if name == "footref":
            _, _, i = arguments(tex, i, 1, optional=False)
            return self._call("#mark[1]", tex, i), i
        if name == "mbox":
            _, (body,), i = arguments(tex, i, 1, optional=False)
            return self._call(f"#box[{run(body)}]", tex, i), i
        if name == "raisebox":
            _, args, i = arguments(tex, i, 2)
            return run(args[1]) if len(args) > 1 else "", i
        if name == "includegraphics":
            _, (path,), i = arguments(tex, i, 1)
            if "hp.png" in path:
                return ":hp:", i
            if "population_token" in path:
                return ":population_token:", i
            return "", i
        if name in ("phantom", "hspace", "hspace*", "vspace", "vspace*", "transparent", "label"):
            _, _, i = arguments(tex, i, 1, optional=False)
            return "", i
        if name == "iftoggle":
            _, args, i = arguments(tex, i, 3, optional=False)
            return run(args[2]) if len(args) == 3 else "", i
        if name == "hyperref":
            _, (body,), i = arguments(tex, i, 1)
            return run(body), i
        if name in ("MakeUppercase",):
            _, (body,), i = arguments(tex, i, 1, optional=False)
            # Everything but the names of commands and glyphs.
            keep = r"\\svg(\[\w*\])?\{[^}]*\}|\\[a-zA-Z]+|[^\\]"
            body = re.sub(keep, lambda m: m[0] if m[0][0] == "\\" else m[0].upper(), body)
            return run(body), i
        if name in SIGNS:
            return SIGNS[name], i
        if name in ACCENTS and re.match(r"\s*(\{\w\}|(?<=\s)\w)", tex[i:]):
            return self._accent(name, tex, i)
        if name in ("repourl", "discordurl", "formurl"):
            return {"repourl": "#repository-url", "discordurl": "#discord-url", "formurl": "#form-url"}[name], i
        if name == "color":
            _, _, i = arguments(tex, i, 1, optional=False)
            return "", i
        if name not in WITHOUT_TEXT and name not in self.reported:
            self.reported.add(name)
            print(f"Not carried over, look at it: \\{name}", file=sys.stderr)
        while i < len(tex) and tex[i] == " " and out.endswith((" ", "")):
            i += 1
        return "", i


ENVIRONMENTS = {
    "multicols": 1, "multicols*": 1, "itemize": 0, "enumerate": 0, "center": 0, "wrapfigure": 2,
    "minipage": 1, "figure": 0, "figure*": 0, "table": 0, "table*": 0, "tikzpicture": 0,
    "tabularx": 2, "tabular": 1,
}
SPACES = {"medskip", "bigskip", "bigbreak", "smallskip", "vfill"}
BREAKS = {"columnbreak", "newpage", "clearpage", "pagebreak"}
SILENT = {"centering", "noindent", "par", "hfill", "linebreak", "cleardoublepage", "phantomsection", "raggedright"}


def unwrap(tex, commands):
    """Peel {..} and \\command{..} layers off a string. Returns (rest, names)."""
    names = []
    while True:
        tex = tex.strip()
        m = re.match(r"\\([a-zA-Z]+)\s*", tex)
        if tex.startswith("{"):
            body, end = group(tex, 0)
            if end == len(tex):
                tex = body
                continue
        if m and m.group(1) in commands:
            names.append(m.group(1))
            rest = tex[m.end() :]
            if rest.startswith("{"):
                body, end = group(rest, 0)
                if end == len(rest):
                    tex = body
                    continue
            tex = rest
            continue
        return tex, names


def label_text(tex, options=""):
    """The text of a TikZ node: (text, facts)."""
    facts = {}
    m = re.search(r"\\textcolor\{([^}]*)\}", tex)
    if m:
        facts["color"] = m.group(1)
    facts["small"] = "\\footnotesize" in tex
    facts["patch"] = "fill=black" in options
    facts["bold"] = "\\textbf" in tex
    while True:
        new, names = unwrap(tex, {"large", "footnotesize", "textbf", "MakeUppercase"})
        m = re.match(r"\\textcolor\{[^}]*\}", new)
        if m:
            new = new[m.end() :]
        if new == tex:
            return new, facts
        if "MakeUppercase" in names:
            facts["upper"] = True
        tex = new


def split_top(tex, separator):
    """Split at a separator that is outside braces and environments."""
    parts, depth, env, start, i = [], 0, 0, 0, 0
    while i < len(tex):
        if tex.startswith("\\begin{", i):
            env += 1
        elif tex.startswith("\\end{", i):
            env -= 1
        if depth == 0 and env == 0 and tex.startswith(separator, i):
            parts.append(tex[start:i])
            i += len(separator)
            start = i
            continue
        if tex[i] == "\\":
            i += 2
            continue
        depth += {"{": 1, "}": -1}.get(tex[i], 0)
        i += 1
    parts.append(tex[start:])
    return parts


def table_rows(body):
    """Rows of cells: each cell is (kind, height, text)."""
    rows = []
    for row in split_top(body, "\\\\"):
        cells = []
        for cell in split_top(row, "&"):
            m = re.search(r"\\(darkcell|lightcell)(left)?", cell)
            if not m:
                cells.append(("empty", None, ""))
                continue
            options, args, _ = arguments(cell, m.end(), 1)
            cells.append((m.group(1) + (m.group(2) or ""), options[0] if options else "0.9", args[0]))
        if any(kind != "empty" for kind, _, _ in cells):
            rows.append(cells)
    return rows


def events(tex):
    """Cut LaTeX into (kind, data...) tuples. Copes with unfinished environments,
    because po4a cuts sources at blank lines."""
    tex = strip_comments(tex)
    out = []
    buffer = ""
    pending = ["par"]
    depth = []

    def flush():
        nonlocal buffer
        text = buffer.strip()
        buffer = ""
        if re.sub(r"[{}\s]|\\(large|footnotesize|scriptsize|centering|par|noindent|,|\\)", "", text):
            out.append((pending[0], len(depth), depth[-1] if depth else None, text))
            pending[0] = "par"

    i, n = 0, len(tex)
    while i < n:
        if tex[i] == "\n":
            m = re.compile(r"\n[ \t]*\n\s*").match(tex, i)
            if m:
                flush()
                i = m.end()
                continue
        if tex[i] != "\\":
            buffer += tex[i]
            i += 1
            continue
        m = re.compile(r"\\([a-zA-Z@]+\*?|.)", re.S).match(tex, i)
        name, j = m.group(1), m.end()
        if name == "begin":
            env, j = group(tex, j)
            flush()
            options, args, j = arguments(tex, j, ENVIRONMENTS.get(env, 0), optional=env not in ("itemize",))
            if env in ("itemize", "enumerate"):
                if env == "enumerate":
                    pass
                depth.append(env)
            elif env in ("tikzpicture", "tabularx", "tabular"):
                stop = tex.find("\\end{" + env + "}", j)
                stop = n if stop < 0 else stop
                body = tex[j:stop]
                if env == "tikzpicture":
                    out.append(("tikz", options, body))
                else:
                    out.append(("table-body", args[-1] if args else "", table_rows(body)))
                j = min(n, stop + len("\\end{" + env + "}"))
            else:
                out.append(("begin", env, args))
            i = j
            continue
        if name == "end":
            env, j = group(tex, tex.index("{", j)) if "{" in tex[j:] else ("", j)
            flush()
            if env in ("itemize", "enumerate"):
                if depth:
                    depth.pop()
            else:
                out.append(("end", env))
            i = j
            continue
        if name == "item":
            flush()
            options, _, j = arguments(tex, j, 0) if re.match(r"\s*\[", tex[j:]) else ([], [], j)
            pending[0] = "item" if not options else "item-plain"
            if options and options[0].strip():
                buffer += options[0]
            i = j
            continue
        if name in ("subsection*", "subsubsection*"):
            flush()
            _, args, j = arguments(tex, j, 1, optional=False)
            text, names = unwrap(args[0], {"MakeUppercase"})
            if name == "subsubsection*" and "MakeUppercase" in names:
                text = text.upper()
            out.append(("heading", 2 if name == "subsection*" else 3, "MakeUppercase" in names, text))
            i = j
            continue
        if name == "addscenariosection":
            flush()
            leading, args, j = arguments(tex, j, 4)
            trailing = []
            while tex[j : j + 1] == "[":
                option, j = group(tex, j, "[", "]")
                trailing.append(option)
            out.append(("scenario", leading, args, trailing))
            i = j
            continue
        if name in ("addsection", "addscenariogroup"):
            flush()
            _, args, j = arguments(tex, j, 2, optional=False)
            out.append((name, args))
            i = j
            continue
        if name in ("hommtable", "hommtablemulticol"):
            flush()
            _, args, j = arguments(tex, j, 2)
            out.append(("table", name, args[0], events(args[1])))
            i = j
            continue
        if name in BREAKS:
            flush()
            out.append(("break", name))
            i = j
            continue
        if name in SPACES:
            flush()
            out.append(("space", name))
            i = j
            continue
        if name in ("vspace", "vspace*"):
            flush()
            _, args, j = arguments(tex, j, 1, optional=False)
            out.append(("space", args[0]))
            i = j
            continue
        if name in ("enlargethispage", "stepcounter", "addcontentsline", "hypertarget"):
            _, args, j = arguments(tex, j, {"addcontentsline": 3, "hypertarget": 2}.get(name, 1), optional=False)
            if name == "addcontentsline" and "numberline" in args[-1]:
                title = re.sub(r"\\protect\\numberline|\{\s*\}", "", args[-1]).strip()
                if title:
                    out.append(("campaign", title))
            i = j
            continue
        if name == "pagetarget":
            flush()
            _, args, j = arguments(tex, j, 2, optional=False)
            out.append(("target", args[0]))
            i = j
            continue
        if name == "footnotetext":
            flush()
            _, args, j = arguments(tex, j, 1, optional=False)
            out.append(("footnotetext", args[0]))
            i = j
            continue
        if name in ("captionof", "caption"):
            flush()
            _, args, j = arguments(tex, j, 2 if name == "captionof" else 1)
            out.append(("caption", args[-1]))
            i = j
            continue
        if name in ("includegraphics", "framedimage", "transparent"):
            # A picture on its own; inside a sentence it stays in the text.
            before = buffer.replace("{", "").strip()
            options, args, j2 = arguments(tex, j, 1)
            if name == "transparent":
                opacity = args[0]
                m = re.compile(r"\s*\{?\s*(\\reflectbox\{)?\s*\\includegraphics").match(tex, j2)
                if m:
                    options, args, j2 = arguments(tex, m.end(), 1)
                    flush()
                    out.append(("image", options, args[0], opacity, bool(m.group(1))))
                    i = j2
                    continue
            elif not before or name == "framedimage":
                buffer = ""
                out.append(("image" if name == "includegraphics" else "framed", options, args[0], None, False))
                i = j2
                continue
            buffer += tex[i:j2]
            i = j2
            continue
        if name in SILENT and not (name in ("linebreak", "raggedright") and buffer.strip()):
            i = j
            continue
        buffer += tex[i:j]
        i = j
        # Copy the arguments of inline commands whole, so \item inside them is not cut.
        while i < n and tex[i] in "{[" and name not in ("large", "\\", "par"):
            closing = "}" if tex[i] == "{" else "]"
            if name == "textit" and re.search(r"\n\s*\n", group(tex, i, tex[i], closing)[0]):
                break
            _, end = group(tex, i, tex[i], closing)
            buffer += tex[i:end]
            i = end
    flush()
    return out


NODE = re.compile(r"\bnode\b")


def tikz_nodes(body):
    """The nodes of a picture: dicts with x, y, options and either image or text."""
    nodes = []
    for m in NODE.finditer(body):
        i = m.end()
        facts = {"options": "", "x": None, "y": None}
        before = re.search(r"\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)\s*$", body[: m.start()])
        if before:
            facts["x"], facts["y"] = float(before.group(1)), float(before.group(2))
        while i < len(body) and body[i] != "{":
            if body[i] == "[":
                text, i = group(body, i, "[", "]")
                facts["options"] += text
                continue
            at = re.compile(r"at\s*\(").match(body, i)
            if at:
                text, i = group(body, at.end() - 1, "(", ")")
                pair = re.fullmatch(r"\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*", text)
                if pair:
                    facts["x"], facts["y"] = float(pair.group(1)), float(pair.group(2))
                continue
            i += 1
        content, _ = group(body, i)
        image = re.search(r"\\includegraphics\s*(\[[^\]]*\])?\s*\{([^}]*)\}", content)
        if "#" in content.replace("\\#", ""):
            continue  # the body of a \newcommand
        if image:
            facts["image"] = image.group(2)
            facts["image-options"] = image.group(1) or ""
        elif "\\captionof" in content:
            facts["caption"] = arguments(content, content.index("\\captionof") + 10, 2)[1][1]
        elif "\\svg" in content:
            continue
        else:
            facts["text"] = content
        nodes.append(facts)
    return nodes
