"""Turns translations/<name>.tex/*.po into translations/<name>.typ/*.po.

The strings to translate come from translations/<name>.typ/<name>.typ.pot, which
po4a writes. Every translated LaTeX string is cut into the same pieces as the .typ
file, converted, and put where its English text is. Fuzzy strings stay fuzzy, and
untranslated strings stay untranslated. What finds no place is reported, never
dropped in silence.
"""

import re

import polib

from latex import Inline, events
from typst import strings


def pieces(tex, inline):
    """The strings of one LaTeX entry. po4a hands out environments without their \\begin."""
    tex = re.sub(r"^\s*\{2\}\s*", "", tex)
    if r"\node" in tex and r"\begin{tikzpicture}" not in tex:
        tex = r"\begin{tikzpicture}" + tex + r"\end{tikzpicture}"
    return [t for t in strings(events(tex), inline) if not t.startswith("[")]


def title_links(folder, lang, links):
    """Links to Scenarios by their translated titles too."""
    found = dict(links)
    for path in folder.glob(f"*.tex/{lang}.po"):
        for entry in polib.pofile(str(path)):
            if not entry.msgstr or not re.search(r"addscenariosection|addsection|addscenariogroup|addcontentsline", entry.msgid):
                continue
            pairs = zip(titles(entry.msgid), titles(entry.msgstr))
            for title, translated in pairs:
                if title in links:
                    found.setdefault(translated, links[title])
    return found


def titles(tex):
    out = []
    for event in events(tex):
        if event[0] == "scenario":
            out.append(event[2][2])
        elif event[0] in ("addsection", "addscenariogroup"):
            out.append(event[1][0])
        elif event[0] == "campaign":
            out.append(event[1])
    return out


def key(text):
    """A string without the marks that a person may have changed in the .typ file."""
    text = re.sub(r"#(?:box|text|strong|emph|super)(?:\([^)]*\))?\[", "[", text)
    text = re.sub(r'#glyph\("([\w-]+)"[^)]*\)', r":\1:", text)
    return re.sub(r"[\s\\*_~\[\];-]|−", "", text).lower()


def unwrap_like(source, msgid, target):
    """When the English string lost a wrapper such as #text(red)[...], so does the translation."""
    at = source.find(msgid)
    if at < 0 or source == msgid:
        return target, source == msgid
    before, after = source[:at], source[at + len(msgid) :]
    if target.startswith(before) and target.endswith(after):
        return target[len(before) : len(target) - len(after)].strip(), True
    return target, False


def noise(text):
    """Placement options and folder names, which LaTeX sources had among their strings."""
    return text.startswith("[") or "/translated/" in text or not has_letters(text)


def has_letters(text):
    return bool(re.search(r"[^\W\d_]", re.sub(r":[a-z][a-z0-9_-]*:|#[\w.-]+(\([^()]*\))?", "", text)))


def convert(name, lang, folder, links, report):
    pot = polib.pofile(str(folder / f"{name}.typ" / f"{name}.typ.pot"))
    old = polib.pofile(str(folder / f"{name}.tex" / f"{lang}.po"))
    english = Inline("en", links)
    other = Inline(lang, title_links(folder, lang, links))
    known = {}
    for entry in old:
        if entry.obsolete or not entry.msgstr:
            continue
        sources = pieces(entry.msgid, english)
        targets = pieces(entry.msgstr, other)
        if len(sources) != len(targets):
            if not entry.fuzzy:
                report(name, lang, "pieces", sources, targets)
                continue
            targets = targets[: len(sources) - 1] + [" ".join(targets[len(sources) - 1 :])]
        pairs = [(a, b) for a, b in zip(sources, targets) if not (noise(a) or noise(b))]
        if not pairs:
            continue
        sources, targets = zip(*pairs)
        previous = pieces(entry.previous_msgid, english) if entry.previous_msgid else []
        for i, (source, target) in enumerate(zip(sources, targets)):
            before = previous[i] if len(previous) == len(sources) else None
            item = {"text": target, "fuzzy": entry.fuzzy, "previous": before, "source": source, "used": False}
            twin = known.get(key(source))
            if twin and not twin["fuzzy"]:
                if not entry.fuzzy and twin["text"] != target:
                    report(name, lang, "two translations", [source], [twin["text"], target])
                continue
            known[key(source)] = item
    new = polib.POFile(wrapwidth=0)
    new.header, new.metadata, new.metadata_is_fuzzy = old.header, old.metadata, old.metadata_is_fuzzy
    for entry in pot:
        item = known.get(key(entry.msgid))
        fresh = polib.POEntry(msgid=entry.msgid, occurrences=entry.occurrences, flags=[f for f in entry.flags if f != "fuzzy"], comment=entry.comment)
        if item:
            item["used"] = True
            fresh.msgstr, same = unwrap_like(item["source"], entry.msgid, item["text"])
            if not same and not item["fuzzy"]:
                report(name, lang, "marks differ", [item["source"], entry.msgid], [item["text"]])
            if item["fuzzy"]:
                fresh.flags.append("fuzzy")
                fresh.previous_msgid = item["previous"]
        elif any(key(entry.msgid) == key(s) for e in old for s in pieces(e.msgid, english)):
            pass  # Not translated in LaTeX either.
        else:
            report(name, lang, "no LaTeX string", [entry.msgid], [])
        new.append(fresh)
    for item in known.values():
        if not item["used"] and has_letters(item["source"]):
            report(name, lang, "not used", [item["source"]], [item["text"]])
    new.save(str(folder / f"{name}.typ" / f"{lang}.po"))
    return new
