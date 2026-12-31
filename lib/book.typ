// The shared look of the Mission Book and the Draft Scenarios.
// Scenario files start with:  #import "/lib/book.typ": *
// What is available here is explained in docs/typst.md.

// ---------------------------------------------------------------- Settings
// Given on the command line: typst compile --input lang=pl ...
#let language = sys.inputs.at("lang", default: "en")
#let single-scenario = "scenario" in sys.inputs
// The monochrome book, for printing in black and white:  tools/build.sh --mono
#let mono = "mono" in sys.inputs

// The English source of a file, or its translation. Translations are made by tools/translate.sh.
//   translated("clash/bloody_grail")
#let translated(file) = {
  if language == "en" { return "/" + file + ".typ" }
  let parts = file.split("/")
  "/" + parts.slice(0, -1).join("/") + "/translated/" + language + "/" + parts.last() + ".typ"
}

// The book's title, the names of its parts and other short texts.
#import translated("sections/language_metadata"): *

#let repository-url = "https://github.com/qwrtln/Homm3BG-mission-book"
#let discord-url = "https://discord.gg/nMbawQkj9R"
#let form-url = "https://docs.google.com/forms/d/e/1FAIpQLSceRQ8iWucXIyB_2GsCm0_du6rq_wU8iKay2R1dedJ0q7XPVw/viewform"

// ---------------------------------------------------------------- Colors
#let antique-white = rgb("#faebd7")
#let parchment-yellow = rgb("#f5e394")
#let bistre = rgb("#3d2b1f")
#let cobalt = rgb("#0047ab")
#let dark-red = rgb("#a30000")
#let sky-blue = rgb("#00bfff")
#let golden-brown = rgb("#996614")
#let amber = rgb("#ff7d00")
#let green = rgb("#00b300")
// The colors of Factions
#let castle-blue = rgb(25, 85, 196)
#let inferno-red = rgb(190, 21, 38)
#let rampart-green = rgb(53, 192, 56)

// ---------------------------------------------------------------- Measures
// The body text grid: a line every 14.446pt, paragraphs and list items 5.978pt apart.
#let body-size = 11.955pt
#let line-top = 11.955pt
#let line-bottom = -2.491pt
#let gap = 5.978pt
#let text-width = 510.24pt

#let book-font = if language == "ru" { ("Liberation Serif",) } else { ("Latin Modern Roman 12", "Latin Modern Roman") }
// Latin Modern has wider letters for small text, so that it stays easy to read.
#let font-for(size) = if language == "ru" or size > 11pt { book-font } else if size < 9pt { ("Latin Modern Roman 8", ..book-font) } else { ("Latin Modern Roman", ..book-font) }
#let display-font = "Liberation Serif"

// ---------------------------------------------------------------- Glyphs
// Writing :gold: in the text puts the glyph assets/glyphs/gold.svg there.
#let glyph-pattern = regex(":[a-z][a-z0-9_-]*:")

// These sit on the text line; all other glyphs drop a little below it.
#let glyphs-on-the-line = (
  "movement", "expert", "reinforce", "level1", "level4", "level6",
  "unit_flying", "arrow_right_gray", "arrow_right",
)
#let tier-glyphs = ("bronze", "silver", "golden", "azure")

// A number behind the name gives a glyph another size, in points:  :might-12:
#let glyph-size = state("glyph-size", 10pt)
#let glyph(name, size: auto) = {
  if name == "hp" { return box(baseline: 20%, image("/assets/images/hp.png", height: 15pt, alt: name)) }
  if name == "population_token" { return box(baseline: 30%, image("/assets/images/population_token.png", height: 17.3pt, alt: name)) }
  if name == "arrows_gray" {
    // This file is a whole page with the arrows in the middle of it.
    return box(baseline: 15%, width: 23pt, height: 10pt, clip: true, place(dx: -0.1pt, dy: -11pt, image("/assets/glyphs/arrows_gray.svg", height: 32.8pt, alt: name)))
  }
  let sized = name.match(regex("^(.+)-(\\d+)$"))
  if sized != none { return glyph(sized.captures.at(0), size: float(sized.captures.at(1)) * 1pt) }
  let plain-name = name.trim("-yellow", at: end).trim("-red", at: end)
  let drop = if plain-name in glyphs-on-the-line { 0% } else if name in tier-glyphs { if size == 20pt { 28% } else { 10% } } else { 15% }
  // The box is lower than the picture, so that a glyph does not push its line down.
  // In monochrome all glyphs are black, and the Unit glyphs carry letters instead of colors.
  let file = if not mono { name } else if name.ends-with("-yellow") { name.trim("-yellow", at: end) } else if name in tier-glyphs { name + "-mono" } else { name }
  let draw(size) = box(inset: (y: -2pt), baseline: drop * size - 2pt, image("/assets/glyphs/" + file + ".svg", height: size, alt: name))
  if size != auto { draw(size) } else if name.starts-with("movement_token") { draw(12pt) } else if name in tier-glyphs { context draw(glyph-size.get()) } else { draw(10pt) }
}

// ---------------------------------------------------------------- Pictures
// Pictures are named by their path under assets/, e.g. "art/bless.png".
// In monochrome the maps are recolored copies, which tools/build.sh makes.
#let map-folder = if mono { "/cache/monochrome-maps/" } else { "/assets/maps/" }

#let picture(path, opacity: 100%, ..size) = {
  if path.starts-with("maps/") { return image(map-folder + path.trim("maps/", at: start), ..size) }
  if opacity == 100% { return image(if path.starts-with("/") { path } else { "/assets/" + path }, ..size) }
  // The web builder makes faded copies itself and names them here: they build faster.
  let ready = str(int(opacity / 1%)) + "/" + path
  if ready in sys.inputs.at("faded", default: "").split(",") { return image("/cache/faded/" + ready, ..size) }
  // Typst has no opacity for images, so wrap the file in a tiny SVG.
  // Its aspect ratio comes from the picture itself.
  context {
    let natural = measure(image("/assets/" + path))
    let (w, h) = (natural.width / 1pt, natural.height / 1pt)
    image(
      bytes(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + str(w) + " " + str(h) + "'><image href='../assets/"
          + path + "' width='" + str(w) + "' height='" + str(h) + "' opacity='" + str(opacity / 100%) + "'/></svg>",
      ),
      format: "svg",
      ..size,
    )
  }
}

#let art(name, ..args) = picture("art/" + name, ..args)

// Puts something at a fixed place on the page, whatever the text around it does.
// x and y are the middle of it, measured from the top left corner of the page.
// `report` gets the page, corner and size of what was put there, and adds to the output.
#let on-page(x: 50%, y: 50%, report: none, body) = context {
  let here-at = here().position()
  let size = measure(body)
  let to-length(value, total) = if type(value) == ratio { value * total } else { value }
  let (middle-x, middle-y) = (to-length(x, page.width), to-length(y, page.height))
  place(
    dx: middle-x - here-at.x - size.width / 2,
    dy: middle-y - here-at.y - size.height / 2,
    // The box keeps pictures that are wider than the text from being cut.
    box(width: size.width, height: size.height, body),
  )
  if report != none { report(here-at.page, middle-x - size.width / 2, middle-y - size.height / 2, size) }
}

// A faint picture behind a whole page.
// `mirrored: true` turns it left to right.
#let backdrop(path, x: 50%, y: 50%, width: 21cm, opacity: 7%, mirrored: false) = on-page(
  x: x, y: y, scale(x: if mirrored { -100% } else { 100% }, picture(path, width: width, opacity: opacity)),
)

// The caption under a picture.
#let caption(body) = align(center, text(weight: "bold", body))

#let outer-gold = rgb("#dbca86")
#let middle-gold = rgb("#6f6749")
#let inner-gold = rgb("#b09e69")

// The triple golden frame around pictures and tables. `behind` is drawn under the body and cut at the frame.
#let gold-frame(behind: none, body) = layout(area => {
  // As wide as the picture in it, which can be narrower than the text.
  let size = measure(width: area.width, body)
  let body = box(width: area.width, body)
  let line(inset, color) = place(top + left, dx: inset, dy: inset, rect(
    width: size.width - 2 * inset, height: size.height - 2 * inset, stroke: 1.3pt + color,
  ))
  block(width: size.width, height: size.height, breakable: false, {
    if behind != none { place(top + left, box(width: 100%, height: 100%, clip: true, place(center + horizon, behind))) }
    place(top + left, body)
    line(1pt, middle-gold)
    line(0pt, outer-gold)
    line(3pt, inner-gold)
  })
})

#let framed(body) = gold-frame(body)

// A tall framed picture on the left, with text next to it.
#let beside(path, width: 169pt, body) = grid(
  columns: (width, 1fr), column-gutter: 13pt,
  pad(top: 2.5pt, framed(picture(path, width: 100%))), body,
)

// An example picture with a line in italics under it.
#let picture-with-text(path, body) = block(width: 183.7pt, breakable: false, {
  picture(path, width: 100%)
  block(above: 7pt, emph(body))
})

// A Scenario map from assets/maps/. `at` pins it to a place on the page:
//   #map("sentinels.png", width: 8.4cm, at: (15cm, 20cm))
// caption-x: where the middle of the caption is, if not below the middle of the map.
// caption-y: where the top of the caption is, if not right below the map: a percentage of its height.
// Labels go in brackets after it, see #label.
#let map(name, width: 100%, at: none, caption: none, caption-size: body-size, caption-x: 50%, caption-y: none, shift: 0pt, ..labels) = {
  let picture = image(map-folder + name, width: 100%)
  let drawing = context block(
    width: width, breakable: false,
    // Arrows drawn on the map need to know its height.
    height: if std.type(width) == length { measure(picture, width: width).height } else { auto },
    picture + place([#metadata("map") <map-place>]) + labels.pos().join(),
  )
  let title = text(font: font-for(caption-size), size: caption-size, weight: "bold", caption)
  if at == none {
    align(center, if caption == none { move(dx: shift, drawing) } else { stack(spacing: 0.6em, move(dx: shift, drawing), align(center, title)) })
  } else {
    let caption-top = if caption-y == none { 100% + 0.6em } else { caption-y }
    // A percentage of a side, a length or a sum of the two, in points.
    let along(value, side) = { let whole = 0% + 0pt + value; (whole.ratio * side + whole.length).to-absolute().pt() }
    // The caption hangs below the map, so that `at` is the middle of the map itself.
    // Where the map stands, for the builder, which lets the reader drag it.
    let report(page, left, top, size) = [#metadata((
      name: name, page: page,
      left: left.to-absolute().pt(), top: top.to-absolute().pt(),
      width: size.width.pt(), height: size.height.pt(),
      caption: if caption != none {
        let hanging = measure(title)
        // The middle of its top edge, from the map's corner.
        (x: along(caption-x, size.width), top: along(caption-top, size.height), width: hanging.width.pt(), height: hanging.height.pt())
      },
    )) <map-place>]
    on-page(x: at.at(0), y: at.at(1), report: report, {
      drawing
      if caption != none { place(top + left, dx: caption-x, dy: caption-top, place(top + center, context box(width: measure(title).width, title))) }
    })
  }
}

// Text on top of a map; x and y are percentages of the map's width and height.
#let label(x, y, color: dark-red, size: 14.35pt, background: none, weight: "bold", leading: 0.69em, body) = place(
  top + left, dx: x, dy: y,
  place(center + horizon, box(
    fill: background, inset: if background == none { 0pt } else { 2pt },
    {
      set par(justify: false, leading: leading, spacing: leading)
      set align(center)
      set text(font: font-for(size), size: size, weight: weight, fill: color, top-edge: "cap-height", bottom-edge: "baseline")
      body
    },
  )),
)

// The same in small black letters: the name of a map that does not fit right below it.
#let caption-at(x, y, size: 9.96pt, weight: "bold", body) = {
  label(x, y, color: black, size: size, weight: weight, body)
  // Its place for the builder, as #map does for its own.
  if type(x) == ratio and type(y) == ratio { place(context {
    let written = measure(text(font: font-for(size), size: size, weight: weight, top-edge: "cap-height", bottom-edge: "baseline", body))
    [#metadata((x: x / 1%, y: y / 1%, width: written.width.pt(), height: written.height.pt())) <map-place>]
  }) }
}

// The name of a place on a map: small blue letters on a dark patch.
#let tag(x, y, body) = label(x, y, color: if mono { white } else { sky-blue }, size: 9.96pt, background: rgb(0, 0, 0, if mono { 50% } else { 30% }), body)

// The name of a Field on a dark Tile: small golden letters, like the numerals on the Tiles.
#let field-name(x, y, body) = label(x, y, color: if mono { black } else { rgb("#f0d68c") }, size: 8pt, leading: 0.3em, body)

// Drawings on a map. Places are percentages of its width and height, like in #label.

// An arrow along some points. A point is (x, y); a curved piece is ((x, y), (x, y), (x, y)):
// two points that pull the line towards them, then its end.
#let pointer(color: dark-red, width: 2.5pt, start, ..points) = place(top + left, layout(area => {
  let at(point) = (point.at(0) * area.width, point.at(1) * area.height)
  let steps = points.pos()
  let last = steps.last()
  let (before, end) = if std.type(last.at(0)) == array { (at(last.at(1)), at(last.at(2))) } else {
    (at(if steps.len() > 1 { steps.at(-2) } else { start }), at(last))
  }
  let angle = calc.atan2((end.at(0) - before.at(0)).pt(), (end.at(1) - before.at(1)).pt())
  place(curve(stroke: width + color, curve.move(at(start)), ..steps.map(step => if std.type(step.at(0)) == array {
    curve.cubic(..step.map(at))
  } else { curve.line(at(step)) })))
  let head = 4 * width
  place(dx: end.at(0), dy: end.at(1), rotate(angle, origin: top + left, place(polygon(
    fill: color, (head * 0.4, 0pt), (-head * 0.6, -head / 2), (-head * 0.6, head / 2),
  ))))
}))

// Things that lie on a Field, turned by an angle.
#let on-field(x, y, angle, body) = place(top + left, dx: x, dy: y, place(center + horizon, rotate(angle, body)))
#let monolith-arrow(x, y, angle) = {
  on-field(x + 0.35%, y + 0.35%, angle, picture("images/movement_token_shadow.png", height: 17pt, opacity: 50%))
  on-field(x, y, angle, glyph("movement_token_green", size: 20pt))
}
// Yellow lines, which stay visible where a light patch would not.
#let hatching = tiling(size: (3pt, 3pt), {
  for shift in (-3pt, 0pt, 3pt) { place(line(start: (shift, 3pt), end: (shift + 3pt, 0pt), stroke: 0.4pt + rgb("#ffff00"))) }
})
#let blocked-field(x, y, angle, size: 1.12cm) = on-field(x, y, angle, polygon.regular(
  vertices: 6, size: size,
  fill: if mono { hatching } else { rgb("#e8d489").transparentize(50%) },
  stroke: if mono { 1.3pt + rgb("#ffff00") } else { 1.4pt + rgb("#e8dc9f") },
))
#let green-border(x, y, angle) = on-field(x, y, angle, line(length: 0.6cm, stroke: (paint: green, thickness: 5pt, cap: "round")))

// A ring around a Monolith on a map. The entrance and the exit of a pair share a color, and the entrance is filled with short dashes.
#let monolith-ring(x, y, color, size, dashed) = on-field(x, y, 0deg, box(width: 0.866 * size, height: size, {
  let corners = ((0, 0.25), (0.433, 0), (0.866, 0.25), (0.866, 0.75), (0.433, 1), (0, 0.75))
  let at(point) = point.map(part => part * size)
  // Each row of dashes is a line where x + y stays the same. It ends in the middle of the ring, which covers its ends.
  if dashed { for row in range(1, 15) {
    let sum = 0.25 + row * 0.095
    let ends = ()
    for (a, b) in corners.zip(corners.slice(1) + corners.slice(0, 1)) {
      let (from, to) = (a.sum() - sum, b.sum() - sum)
      if from * to < 0 { ends.push(at(a.zip(b).map(((m, n)) => m + (n - m) * from / (from - to)))) }
    }
    if ends.len() == 2 {
      let (start, end) = ends.sorted(key: point => point.first())
      // The dashes of one row stand a little further along than those of the row before.
      let phase = (start.first() - start.last()) * 0.707 + row * 0.8pt
      place(line(start: start, end: end, stroke: (paint: color.transparentize(40%), thickness: 0.9pt, dash: (array: (2.1pt, 1.7pt), phase: phase))))
    }
  } }
  place(polygon(stroke: 2.4pt + color, ..corners.map(at)))
}))
#let monolith-entrance(x, y, color, size: 1.27cm) = monolith-ring(x, y, color, size, true)
#let monolith-exit(x, y, color, size: 1.27cm) = monolith-ring(x, y, color, size, false)
// The yellow edge of a Tile that Heroes can't cross, along some points.
#let closed-edge(start, ..points) = place(top + left, layout(area => {
  let at(point) = (point.at(0) * area.width, point.at(1) * area.height)
  place(curve(
    stroke: (paint: rgb("#ffee80"), thickness: 2.4pt, cap: "round", join: "round"),
    curve.move(at(start)), ..points.pos().map(point => curve.line(at(point))),
  ))
}))

// ---------------------------------------------------------------- Banners
// A line in the table of contents without a heading of its own.
#let toc-entry(body) = place(hide[#heading(level: 1, outlined: true, bookmarked: true, offset: 0, body) <campaign>])

#let ratings = (azure: azure-rating, golden: golden-rating, silver: silver-rating, bronze: bronze-rating)

#let banner(kicker, title, icon, lines: 1, rating: none, shift: 0pt, outline-level: 2) = {
  let height = if lines == 1 { 122.4pt } else { 159pt }
  let display = text.with(font: display-font, weight: "bold", fill: if mono { black } else { antique-white }, hyphenate: false)
  block(width: 100%, height: (if lines == 1 { 101.8pt } else { 134.5pt }) - (if kicker == none { 7.8pt } else { 0pt }), below: 0pt, {
    // Chapters have their banner a little further to the left, and their title lower.
    let edge = if kicker == none { -3.9pt } else { 0pt }
    place(top + left, dx: edge - 10.1pt, dy: -36pt, image("/assets/layout/section_heading" + (if mono { "_monochrome" }) + ".png", width: 538.3pt, height: height, fit: "stretch"))
    place(top + left, dx: edge + 34.7pt, dy: -36pt, box(width: 68.9pt, height: height, align(center + horizon, picture(icon, width: 68.9pt))))
    place(top + left, dx: edge + (if lines == 1 { 96pt } else { 108pt }) + shift + if kicker == none { -1pt } else { 1pt } + if lines == 2 { 3pt }, dy: if kicker == none { -33.9pt } else if lines == 2 { -41pt } else { -38pt }, box(width: if lines == 1 { 396pt } else { 372pt }, height: height, align(center + horizon, {
      set par(justify: false, leading: 4.2pt, spacing: 0pt)
      if kicker != none {
        block(display(size: 10.9pt, tracking: 0.2em, spacing: 160%, upper(kicker)))
        v(3.7pt)
      }
      show heading: it => display(size: 24.79pt, top-edge: 20pt, bottom-edge: -5pt, upper(it.body))
      heading(level: outline-level, outlined: true, bookmarked: true, offset: 0, title)
    })))
    if rating != none {
      place(top + right, dx: -8pt, dy: height - 62pt, display(size: 8pt, rating))
    }
  })
}

// Columns of text:  #columns(2)[ ... ]
// They go down to the foot of the page. If something follows them on their last page, use
//   #columns(2, fill-page: false)[ ... ]
// and they end where their text ends.
//
// In a column that is full, the space around the headings grows until the text reaches the
// foot of the page: five parts above a heading and one part below it.
#let column-top = state("column-top", 0pt)
#let column-kind = state("column-kind", none)

// Whether the columns fill the page we are on.
#let page-is-filled() = {
  if column-kind.get() == "natural" {
    let ends = query(selector(<columns-end>).after(here()))
    ends.len() > 0 and ends.first().location().page() > here().page()
  } else { column-kind.get() == "filled" }
}
// In translations a line of its own in bold, like *4th Round:*, never stays behind at the foot of
// a column when its text goes to the next one. The English pages have their breaks where the
// book wants them; put a  #next-column()  before such a line there.
#let keep-bold-lines(body) = {
  if language == "en" or not body.has("children") { return body }
  let (space, parts) = ([ ].func(), body.children)
  for (i, part) in parts.enumerate() {
    let before = parts.slice(0, i).rev().find(p => p.func() != space)
    let after = parts.slice(i + 1).find(p => p.func() != space)
    let starts-a-line = before == none or before.func() in (parbreak, heading, list.item, enum.item)
    let ends-it = after != none and after.func() in (parbreak, list.item, enum.item)
    if part.func() == strong and starts-a-line and ends-it { block(sticky: true, part) } else { part }
  }
}

#let columns(count, gutter: 1cm, fill-page: true, body) = {
  context column-top.update(here().position().y)
  column-kind.update(if fill-page { "filled" } else { "natural" })
  std.columns(count, gutter: gutter, {
    keep-bold-lines(body)
    if fill-page { v(0.01fr) }
    [#metadata("end") <columns-end>]
  })
  column-kind.update(none)
}

#let stretch(parts) = context {
  let y = here().position().y
  if page-is-filled() and (parts == 1 or (calc.abs((y - column-top.get()).pt()) > 1 and y > 69.5pt)) {
    block(above: 0pt, below: 0pt, height: parts * 0.00001fr, sticky: true)
  }
}
#let stretching-heading(above, below, body) = context {
  // In text set closer, the space around headings shrinks as well.
  let share = calc.min(1, par.spacing / gap)
  v(above * share, weak: true)
  // From here on everything moves to the next column together with the heading.
  block(above: 0pt, below: 0pt, height: 0pt, sticky: true)
  stretch(5)
  block(above: 0pt, below: 0pt, sticky: true, body)
  stretch(1)
  v(below * share, weak: true)
}

// Two columns of the same height, for text with something below it on the same page.
// In a longer text use  #columns(2)[...]  with a  #colbreak()  where the second column starts.
// extra: how many lines to add if the second column does not take the rest of the text
#let balanced-columns(extra: 0.5, body) = layout(area => {
  let whole = measure(block(width: (area.width - 1cm) / 2, body)).height
  block(height: whole / 2 + extra * 14.446pt, std.columns(2, gutter: 1cm, body))
})

// Starts the next column, unless the text has already run into it. A translation is
// often longer than the English text, and a #colbreak() would then leave a column empty.
// With  spread: true  the space around the headings grows until the text fills the column.
#let next-column(spread: false) = {
  [#block(height: 0pt, spacing: 0pt) <text-end>]
  context {
    let end = query(selector(<text-end>).before(here())).last().location().position()
    if end.y > 0.17 * page.height {
      if not spread and page-is-filled() { v(0.01fr) }
      // Weak: nothing happens at the top of an empty column.
      colbreak(weak: true)
    }
  }
}

// The line of the credits that names the translators of this language.
#let translators(body) = if body != [Translators placeholder] { body } else { hide(body) }

// The small capitals after the name of a Boss.
#let small-note(body) = text(font: font-for(7.97pt), size: 7.97pt, body)

// An ordinal without the raised ending: #plain("2nd")
#let plain(ordinal) = ordinal.slice(0, -2) + h(0pt) + ordinal.slice(-2)

// Scenarios have their headings in capitals.
#let uppercase-headings = state("uppercase-headings", true)

// The banner that opens a Scenario:
//   #scenario(type: [Clash Scenario], title: [Bloody Grail], image: "images/bloody-grail.png")
// rating: how players liked it: "azure", "golden", "silver" or "bronze".
// lines: 2 makes a taller banner for a long title.
// campaign: the campaign's name, on its first Scenario only; it goes to the table of contents.
#let scenario(type: none, title: none, image: none, lines: 1, rating: none, shift: 0pt, campaign: none) = {
  uppercase-headings.update(true)
  if campaign != none { toc-entry(campaign) }
  banner(type, title, image, lines: lines, rating: if rating != none { ratings.at(rating) }, shift: shift)
}

// The banner that opens a chapter which is not a Scenario, like the Introduction.
// Headings after it are not in capitals, unless it says  capitals: true.
#let chapter(title: none, image: none, capitals: false) = {
  uppercase-headings.update(capitals)
  banner(none, title, image, outline-level: 1)
}

// The full-page picture that opens a group of Scenarios.
#let parchment = image("/assets/layout/tausta.png", width: 100%, height: 100%, fit: "stretch")
#let bottom-strip = place(bottom + left, image("/assets/layout/bottom.png", width: 100%, height: 5%, fit: "stretch"))
// The background of a page with a picture on all of it. In monochrome there is no picture, only the strip at the foot.
#let plain-paper = if mono { bottom-strip } else { parchment }
#let scenario-group(title, picture-file) = {
  set page(footer: none, background: plain-paper)
  if not mono { on-page(picture(picture-file, height: 29.7cm)) }
  on-page(image("/assets/layout/grouping_heading.png", width: text-width))
  on-page(box(width: text-width, align(center, {
    show heading: it => text(font: display-font, size: 24.79pt, weight: "bold", fill: if mono { black } else { bistre }, move(dy: 3.9pt, upper(it.body)))
    heading(level: 1, outlined: true, bookmarked: true, offset: 0, title)
  })))
  pagebreak()
}

// ---------------------------------------------------------------- Tables
#let table-text = text.with(font: display-font, size: body-size, top-edge: 11.955pt, bottom-edge: -2.491pt)

// A table cell stretched over the rows below it is followed there by the word `above`:
//   [1], [This cell is two rows high],
//   [2], above,
#let above = metadata("above")

#let row-gap = 5.3pt
#let column-gap = 7.15pt

// Makes the lines of a centered cell about equally long, instead of a full line and a short one.
#let balanced(body) = if body.func() == picture or repr(body.func()) in ("context", "image") { body } else { layout(area => {
  let height(width) = measure(block(width: width, body)).height
  let full = height(area.width)
  let (low, high) = (area.width * 0.4, area.width)
  if full > 20pt {
    while high - low > 2pt {
      let middle = (low + high) / 2
      if height(middle) <= full { high = middle } else { low = middle }
    }
  }
  block(width: high, body)
}) }
#let dark-cell(height, body, side: center) = block(
  width: 100%, height: height, stroke: 1pt + rgb("#634831"), fill: rgb(32, 22, 12, 50%),
  inset: (left: if side == left { 4.8pt } else { 0pt }), align(side + horizon, if side == center { balanced(text(weight: "bold", body)) } else { text(weight: "bold", body) }),
)
#let light-cell(height, body, side: center) = block(
  width: 100%, height: height, stroke: 1pt + rgb("#77543e"), fill: if mono { none } else { rgb(32, 22, 12, 25%) },
  inset: if side == left { (left: 4.8pt, right: 0pt) } else { 0pt }, align(side + horizon, if side == center { balanced(text(fill: if mono { black } else { white }, body)) } else { text(fill: if mono { black } else { white }, hyphenate: false, body) }),
)
#let table-title(gap, body) = block(below: gap, text(weight: "bold", body))

// The frame and the brown background of a table. Several parts get a line between them.
#let table-frame(narrow: false, height: auto, tier-size: 12pt, ..parts) = {
  let background = "/assets/layout/table-background" + (if narrow { "-multicol" }) + ".jpg"
  block(above: 12.4pt, below: 22pt, gold-frame(behind: if not mono { image(background, width: 100%) }, block(
    width: 100%, height: height, inset: (y: if height == auto { 24pt } else { 0pt }),
    align(center + horizon, {
      show: table-text.with(fill: if mono { black } else { parchment-yellow }, hyphenate: true)
      show link: it => { set text(fill: amber) if not mono; it }
      set par(justify: false)
      glyph-size.update(tier-size)
      parts.pos().join(block(above: 14pt, below: 14pt, line(length: 95%, stroke: 0.5pt + if mono { black } else { rgb("#ffff00") })))
      glyph-size.update(10pt)
    }),
  )))
}

// The rows of a table, without the frame. Takes the same settings as #game-table.
#let table-rows(width: 95%, title: none, title-gap: 13.6pt, title-cell: none, columns: 1, header: (), heights: 0.9cm, header-height: 0.9cm, dark-column: true, align-cells: center, align-dark: center, ..cells) = {
  let widths = if std.type(columns) == int { (1fr,) * columns } else if std.type(columns) == array { columns } else { (columns,) }
  let count = widths.len()
  let header = if std.type(header) == content { (header,) } else { header }
  let height-of(row) = if std.type(heights) == array { heights.at(calc.min(row, heights.len() - 1)) } else { heights }
  let cells = cells.pos()
  if title != none { table-title(title-gap, title) }
  layout(area => {
    let line = 0.95 * area.width
    let has-rest = widths.any(w => std.type(w) == fraction)
    move(dx: 1.8pt, box(width: if has-rest { width * line - column-gap } else { auto }, grid(
    columns: widths.map(w => if std.type(w) == ratio { w * line } else { w }), column-gutter: column-gap, row-gutter: row-gap,
    ..if title-cell != none { (grid.cell(colspan: count, dark-cell(header-height, title-cell)),) },
    ..header.map(cell => if cell == [] { [] } else { dark-cell(header-height, cell) }),
    ..for (i, cell) in cells.enumerate() {
      if cell == above { continue }
      let row = calc.quo(i, count)
      let height = height-of(row)
      let rows = 1
      while cells.at(i + rows * count, default: none) == above {
        height += height-of(row + rows) + row-gap
        rows += 1
      }
      let dark = dark-column and calc.rem(i, count) == 0
      (grid.cell(rowspan: rows, if dark { dark-cell(height, cell, side: align-dark) } else { light-cell(height, cell, side: align-cells) }),)
    },
    )))
  })
  if title != none { v(2.8pt) }
}

// A brown framed table.
//   title: the line above it (title-cell: the same, in a dark cell)
//   title-gap: the space between that line and the cells
//   columns: the widths of the columns, as a part of the width of the text; 1fr takes what is left
//   width: the width of all of them together
//   header: the cells of the top row, if there is one
//   heights: the height of the rows below it: one length for all, or a list
//   height: the height of the whole frame; leave it out to fit the rows
//   narrow: true for a table inside a column of text
//   tier-size: the size of the :bronze:, :silver:, :golden: and :azure: glyphs in it
//   Every other cell goes in brackets, row by row; the first cell of a row is its dark label.
#let game-table(narrow: false, height: auto, tier-size: 12pt, ..rows) = table-frame(narrow: narrow, height: height, tier-size: tier-size, table-rows(..rows))

// A note for a mark that stands several times in a table: put #mark in the table, and
// #marked-note[Text of the note] below the table. The note goes to the foot of the page.
#let raised(body) = super(typographic: false, size: 8pt, baseline: -4.3pt, body)
#let mark = context text(fill: if mono { golden-brown } else { amber }, raised(str(counter(footnote).get().first() + 1)))
#let marked-note(body) = {
  show footnote: box(width: 0pt)
  footnote(body)
}

// ---------------------------------------------------------------- Front matter
// The full-page picture on the outside of the book.
#let cover(picture-file, title: none, subtitle: none, subtitle-width: 357.2pt) = {
  // Without its picture the back cover is empty, so the monochrome book ends before it.
  if mono and title == none { return }
  set page(footer: none, background: plain-paper)
  if not mono { on-page(picture(picture-file, height: 29.7cm)) }
  if title != none { on-page(y: 119.6pt, picture(title, width: 357.1pt)) }
  if subtitle != none { on-page(y: 698.5pt, picture(subtitle, width: subtitle-width)) }
}

// The old paper behind the Notes. In monochrome, a faint picture takes its place: it is part of
// the page's background (see #mission-book), so that it does not lie over the banner.
#let notes-shade = if not mono { on-page(picture("layout/notes_shade.png", width: 21cm, height: 29.7cm)) }

#let months = (
  en: ("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"),
  pl: ("stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"),
  fr: ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"),
  cs: ("ledna", "února", "března", "dubna", "května", "června", "července", "srpna", "září", "října", "listopadu", "prosince"),
  de: ("Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"),
  ru: ("января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"),
)
#let today = {
  let date = datetime.today()
  let (day, month, year) = (str(date.day()), months.at(language).at(date.month() - 1), str(date.year()))
  if language == "en" [#month #day, #year] else if language in ("cs", "de") [#day. #month #year] else if language == "ru" [#day #month #year г.] else [#day #month #year]
}

// Text that stays on one line, even if it is wider than its column.
#let one-line(body) = box(width: 100%, align(left, box(width: 8cm, body)))

// QR codes side by side. Each is a picture from assets/qr-codes/ and the text under it.
#let qr-codes(width: 121pt, ..codes) = {
  set par(justify: false)
  set text(hyphenate: false)
  grid(
    columns: (1fr,) * codes.pos().len(), column-gutter: 1cm, align: center,
    ..codes.pos().map(((file, body)) => { picture("qr-codes/" + file, width: width); move(dy: -4pt, block(above: 2pt, body)) }),
  )
}

// The page after the cover. The three texts at the end go under the QR codes.
#let inside-cover(title: none, author: none, version: none, unreleased: none, license: true, about, form, discord, github) = {
  set page(footer: none, background: plain-paper)
  on-page(y: 734.3pt, picture("layout/rampart_background.png", width: 601.3pt))
  set align(center)
  set par(justify: false)
  set text(hyphenate: false)
  v(36.8pt)
  picture("images/title.png", width: 6cm)
  block(above: 13pt, text(font: ("Latin Modern Roman 17", ..book-font), size: 20.66pt, title))
  block(above: 27.4pt, text(size: 14.35pt, author))
  block(above: 19.8pt, text(size: 14.35pt, today))
  let commit = sys.inputs.at("commit", default: none)
  block(above: 18pt, if commit != none [
    #unreleased #link(repository-url + "/commit/" + commit)[#commit.slice(0, 7)].
  ] else [
    #version #read("/.version").trim()
    #if license [~~#text(font: "CCIcons", size: 14.35pt, tracking: 1.3pt, if language in ("fr", "de") { "cbea" } else { "cbna" })]
  ])
  block(above: 17.9pt, about)
  v(18.4pt)
  qr-codes(("form.png", form), ("discord.png", discord), ("github.png", github))
}

#let contents-titles = (en: "Contents", pl: "Spis treści", fr: "Table des matières", cs: "Obsah", de: "Inhaltsverzeichnis", ru: "Содержание")

// The table of contents, with a tall picture next to it.
// fill: whether the lines move apart to reach the foot of the page.
#let contents(image: none, fill: false) = {
  place(top + right, box(height: 712.3pt, picture(image, width: 241pt)))
  show: block.with(width: 241pt, height: if fill { 690.6pt } else { auto })
  let room(parts) = if fill { v(parts * 1fr) }
  show outline: set heading(offset: 0)
  show outline.entry: it => {
    let strong = it.level == 1
    let campaign = it.element.at("label", default: none) == <campaign>
    if strong { v(12pt) + room(5) }
    room(1)
    block(above: 0pt, below: 0pt, inset: (left: if campaign { 13.5pt } else if strong { 0pt } else { 17.6pt }), link(
      it.element.location(),
      {
        text(weight: if strong { "bold" } else { "regular" }, it.element.body)
        set text(fill: black)
        box(width: 1fr, repeat[.]) + box(width: 20pt, align(right, text(weight: "bold", it.page())))
      },
    ))
  }
  set par(justify: false, spacing: 0pt)
  block(above: 0pt, below: 0pt, text(size: 17.22pt, weight: "bold", contents-titles.at(language)))
  outline(title: none, depth: 2)
}

// ---------------------------------------------------------------- Links
// #link(<sentinels>)[Sentinels] leads to the Scenario labelled <sentinels>.
// In a single-Scenario PDF the target is missing, so the text stays plain there.
#let style-links(body) = {
  show link: it => {
    if type(it.dest) == location { text(fill: golden-brown, it) } else if type(it.dest) == std.label {
      if single-scenario and query(it.dest).len() == 0 { it.body } else { text(fill: golden-brown, it) }
    } else { text(fill: rgb("#00adef"), it) }
  }
  body
}

// ---------------------------------------------------------------- The page
// The indent of a line that somebody says, in languages that write dialogue with dashes:
//   #dialogue -- Find it! -- she roared.
#let dialogue = h(10pt)

// Sets the text of a Scenario closer together, so that a longer translation takes as many pages
// as the English text. 80% means that all spaces between paragraphs, list items and headings have
// 80% of their usual height. A translation adds it below #scenario(...), in its .po file:
//   #show: closer.with(80%)
#let closer(usual, body) = {
  let share = float(sys.inputs.at("closer", default: usual / 100%))
  if share == 1 { return body }
  set par(spacing: gap * share)
  set block(spacing: gap * share)
  set list(spacing: gap * share)
  set enum(spacing: gap * share)
  set terms(spacing: gap * share)
  body
}

// Adds the next chapter to the book, on a new page: #add("clash/bloody_grail")
#let add(file) = {
  pagebreak(weak: true)
  include translated(file)
}


// The short line above the first footnote of a page.
#let footnote-rule(note) = {
  let first = query(footnote).find(it => it.location().page() == note.location().page())
  let width = if column-kind.at(first.location()) == "filled" { 96.4pt } else { 204.1pt }
  if first.location() == note.location() { place(top, dy: -3.4pt, line(length: width, stroke: 0.4pt)) }
}

#let mission-book(title: none, body) = {
  set document(title: title)
  set page(
    paper: "a4",
    margin: (top: 68.88pt, bottom: 81.5pt, x: 42.52pt),
    background: context {
      if not mono { parchment } else if query(<notes>).any(it => it.location().page() == here().page()) {
        place(picture("layout/citadel_background.jpg", width: 100%, height: 100%, fit: "stretch", opacity: 44%))
      }
      bottom-strip
    },
    footer-descent: 0pt,
    footer: context place(top + center, dy: 42.7pt, text(size: body-size, counter(page).display())),
    columns: 1,
  )
  set text(
    font: book-font, size: body-size, lang: language, hyphenate: true, overhang: true, costs: (hyphenation: 20%, runt: 100%, widow: 100%, orphan: 100%),
    top-edge: line-top, bottom-edge: line-bottom, number-width: "proportional",
  )
  set par(
    justify: true, leading: 0pt, spacing: gap,
    justification-limits: (tracking: (min: -0.01em, max: 0.01em), spacing: (min: 66%, max: 150%)),
  )
  set block(spacing: gap)
  set footnote.entry(gap: 0pt, clearance: 5pt, separator: v(3.4pt))
  show footnote.entry: it => {
    set text(font: font-for(9.96pt), size: 9.96pt, top-edge: 8.6pt, bottom-edge: -3.36pt)
    set par(leading: 0pt, spacing: 0pt)
    footnote-rule(it.note)
    let number = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))
    if language == "fr" {
      // French sets the number like a word of the text: "5. Pour le..."
      par(first-line-indent: (amount: 13.3pt, all: true), [#number.#h(5pt)#it.note.body])
    } else {
      grid(columns: (10pt, 1fr), move(dy: 1pt, raised(number)), par(it.note.body))
    }
  }
  show footnote: it => if language == "fr" { h(1.6pt) } + raised(link(it.location(), text(fill: golden-brown, numbering(it.numbering, ..counter(footnote).at(it.location())))))

  set list(
    indent: 11.95pt, body-indent: 5.6pt, spacing: gap,
    marker: (
      box(width: 11.95pt, height: 6pt, place(top, dy: -3pt, image("/assets/layout/listdot.png", width: 11.95pt, height: 12.1pt))),
      box(width: 6.7pt, height: 6.4pt, place(top, polygon(stroke: 0.45pt, (0.6pt, 0.4pt), (0.6pt, 5.7pt), (5.2pt, 3.05pt)))),
    ),
  )
  // Lists inside lists start closer to the text above them.
  show list: it => { set list(indent: 3.5pt, body-indent: 5pt); it }
  set enum(indent: 14.9pt, body-indent: 5.6pt, spacing: gap, numbering: "1.")
  // Numbers inside a bulleted list stand further in, unless a file says  #set enum(indent: 0pt).
  show list: it => {
    set enum(indent: 10.6pt) if enum.indent != 0pt
    set enum(body-indent: 6pt)
    it
  }
  show enum: it => { set enum(indent: -6.3pt, body-indent: 6pt, numbering: "(a)"); it }

  // Lines like  / +1: text  with the bold part standing before the text.
  set terms(separator: h(5pt), indent: 6pt, hanging-indent: 18pt, spacing: gap)

  set heading(offset: 1, outlined: false, bookmarked: false)
  // Headings with === are smaller and stay as they are written.
  show heading.where(level: 4): it => stretching-heading(
    14pt, 7.8pt,
    text(size: body-size, weight: "bold", hyphenate: false, par(justify: false, it.body)),
  )
  show heading.where(level: 3): it => context stretching-heading(
    19.75pt, 7.7pt,
    pad(right: -9pt, text(size: 14.35pt, weight: "bold", hyphenate: false, top-edge: line-top, bottom-edge: line-bottom, par(justify: false, leading: 3.55pt, if uppercase-headings.get() { upper(it.body) } else { it.body }))),
  )
  // The body font has no letters that are both bold and slanted; its smaller sister has them.
  let slanted = if language == "ru" { display-font } else { "Latin Modern Roman" }
  show strong: it => { show emph: set text(font: slanted); it }
  show heading: it => { show emph: set text(font: slanted); it }
  show emph: it => { show strong: set text(font: slanted); it }
  // Ordinals: 6th is set with a raised "th".
  show regex("\b\d+(st|nd|rd|th)\b"): it => {
    let number = it.text.slice(0, -2)
    number + super(typographic: false, size: 8pt, baseline: -4.3pt, it.text.slice(-2))
  }
  // French ordinals: 1er and 6e.
  show: body => if language == "fr" {
    show regex("\\b\\d+(er|e)\\b"): it => {
      let ending = it.text.find(regex("(er|e)$"))
      it.text.trim(ending, at: end) + super(typographic: false, size: 8pt, baseline: -4.3pt, ending)
    }
    body
  } else { body }
  // Polish and Czech: a word of one letter never ends a line, so the space behind it does not break.
  let short-words = (pl: "aiouwz", cs: "aikosuvz").at(language, default: none)
  show: body => if short-words != none {
    show regex("(?i)\\b[" + short-words + "] "): it => it.text.slice(0, -1) + sym.space.nobreak
    body
  } else { body }
  // French puts a space before these marks and inside its quotes.
  show: body => if language == "fr" {
    show regex("[\\p{L}\\d)\\]] ?[:;!?](\\s|$)"): it => {
      let mark = it.text.trim().last()
      it.text.trim().slice(0, -1).trim() + (if mark == ":" { sym.space.nobreak } else { sym.space.nobreak.narrow }) + mark
      if it.text.ends-with(regex("\\s")) { " " }
    }
    show regex("« ?| ?»"): it => if "«" in it.text { "«" + sym.space.nobreak } else { sym.space.nobreak + "»" }
    body
  } else { body }
  show "LaTeX": box({
    "L"
    h(-0.36em)
    text(size: 0.7em, baseline: -0.29em, "A")
    h(-0.15em)
    "T"
    h(-0.17em)
    text(baseline: 0.22em, "E")
    h(-0.125em)
    "X"
  })
  show glyph-pattern: it => glyph(it.text.slice(1, -1))
  show: style-links
  body
}
