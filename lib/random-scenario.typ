// The drawings of the Random Scenario chapter: the table of central Tiles and
// the example of building a map. Only sections/random_scenario.typ uses them.
#import "/lib/book.typ": *

#let tile(name, width: 75%) = picture("maps/" + name, width: width)

// The table of central Map Tiles. The middle and right columns are one cell each.
#let central-tiles(title: none, header: (), small: [S], medium: [M], large: [XL], hill: none, grail: none) = table-frame(
  narrow: true,
  {
    table-title(title)
    grid(
      columns: (1.9em, 1fr, 1fr, 1fr), column-gutter: 7pt, row-gutter: 5pt,
      [], ..header.map(cell => dark-cell(1.4cm, cell)),
      dark-cell(1.8cm, small), light-cell(1.8cm, tile("near-tile.png")),
      grid.cell(rowspan: 3, light-cell(6.15cm, tile("center-tile.png") + hill)),
      grid.cell(rowspan: 3, light-cell(6.15cm, tile("center-tile.png") + grail)),
      dark-cell(2.2cm, medium), light-cell(2.2cm, tile("medium.png", width: 95%)),
      dark-cell(1.8cm, large), light-cell(1.8cm, tile("center-tile.png")),
    )
  },
)

// An arrow in a Faction's color. x and y say where its tip is on the picture.
#let arrow(x, y, angle, color) = place(top + left, dx: x, dy: y, rotate(-angle, origin: top + left, {
  let paint = color.transparentize(20%)
  place(line(start: (-0.8cm, 0pt), end: (-6pt, 0pt), stroke: 1.6pt + paint))
  place(polygon(fill: paint, (0pt, 0pt), (-7pt, -3.6pt), (-7pt, 3.6pt)))
}))

// One step of the example: a picture with arrows on it and its number below.
#let step(number, ..arrows) = {
  let file = if number == 9 { "finish" } else if number > 6 { "far-" + str(number - 6) } else { str(number) }
  block(width: 128.5pt, spacing: 0pt, {
    picture("maps/free-for-all-xl-" + file + ".png", width: 100%)
    for body in arrows.pos() { body }
  })
  block(above: 4pt, below: 0pt, text(size: 14.35pt, weight: "bold", str(number)))
}

#let steps(..rows) = grid(columns: (1fr, 1fr, 1fr), align: center + bottom, row-gutter: 0pt, ..rows)
#let rule = grid.cell(colspan: 3, line(length: 98%, stroke: 0.5pt + rgb("#404040")))

// Steps 1 to 6, one column for each player.
#let steps-by-player(castle: none, inferno: none, rampart: none) = {
  let head(color, body) = grid.cell(inset: (y: 14pt), text(fill: color, weight: "bold", body))
  block(above: 20pt, below: 17pt, {
    // The colored columns behind the steps.
    for (at, width, color) in ((0.95%, 30%, castle-blue), (36%, 30%, inferno-red), (71%, 28%, rampart-green)) {
      place(top + left, dx: at, rect(width: width, height: 329.6pt, fill: color.transparentize(90%)))
    }
    steps(
      head(castle-blue, castle), head(inferno-red, inferno), head(rampart-green, rampart),
      step(1, arrow(49%, 79%, 60deg, castle-blue)),
      step(2, arrow(62%, 88%, 160deg, inferno-red)),
      step(3, arrow(19%, 29%, -60deg, rampart-green)),
      rule,
      v(13pt), [], [],
      step(4, arrow(45%, 20%, -30deg, castle-blue)),
      step(5, arrow(78%, 75%, 210deg, inferno-red)),
      step(6, arrow(24%, 65%, 120deg, rampart-green)),
      rule,
    )
  })
}

// Steps 7 to 9.
#let last-steps = block(above: 17pt, steps(
  step(7, arrow(18%, 11%, -30deg, rampart-green), arrow(28%, 97%, 60deg, inferno-red), arrow(93%, 11%, -120deg, castle-blue)),
  step(8, arrow(7%, 9%, -60deg, rampart-green), arrow(3%, 97%, 30deg, inferno-red), arrow(82%, 5%, -150deg, castle-blue)),
  step(9, arrow(3%, 5%, -30deg, rampart-green), arrow(0%, 73%, 30deg, inferno-red), arrow(99%, 5%, -150deg, castle-blue)),
  rule,
))
