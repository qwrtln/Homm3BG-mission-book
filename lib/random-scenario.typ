// The drawings of the Random Scenario chapter: the example of building a map. Only sections/random_scenario.typ uses them.
#import "/lib/book.typ": *

#let tile(name, width: 44.2pt) = picture("maps/" + name, width: width)

// An arrow in a Faction's color. x and y say where its tip is on the picture, the angle where it points.
#let arrow(x, y, angle, color) = place(top + left, dx: x, dy: y, rotate(-angle, origin: top + left, {
  let paint = color.transparentize(20%)
  place(line(start: (-20.5pt, 0pt), end: (-9pt, 0pt), stroke: 2.2pt + paint))
  place(polygon(fill: paint, (0pt, 0pt), (-9pt, -5.4pt), (-9pt, 5.4pt)))
}))

// One step of the example: a picture with arrows on it and its number below.
// x is the middle of the picture and y its lower edge, measured from the corner of the drawing.
#let step(number, x, y, ..arrows) = {
  let file = if number == 9 { "finish" } else if number > 6 { "far_" + str(number - 6) } else { str(number) }
  let width = 128.5pt
  place(top + left, dx: x - width / 2, dy: y, place(bottom + left, block(width: width, {
    picture("maps/random_scenario_free_for_all_xl_" + file + ".png", width: 100%)
    for body in arrows.pos() { body }
  })))
  place(top + left, dx: x - width / 2, dy: y + 10.5pt, box(width: width, align(center, text(
    size: 14.35pt, weight: "bold", top-edge: "cap-height", bottom-edge: "baseline", str(number),
  ))))
}

#let rule(y) = place(top + left, dx: 5pt, dy: y, line(length: 500.1pt, stroke: 0.5pt + rgb("#404040")))

// Steps 1 to 6, one column for each player.
#let steps-by-player(castle: none, inferno: none, rampart: none) = block(width: 100%, height: 329.6pt, above: 19.9pt, below: 20.8pt, {
  for (x, width, color, name, shift) in (
    (4.9pt, 153.1pt, castle-blue, castle, 4pt),
    (183.5pt, 153.1pt, inferno-red, inferno, 1.4pt),
    (362.1pt, 142.9pt, rampart-green, rampart, 0pt),
  ) {
    place(top + left, dx: x, rect(width: width, height: 329.6pt, fill: color.transparentize(90%)))
    place(top + left, dx: x + shift, dy: 17.4pt, box(width: width, align(center, text(fill: color, weight: "bold", name))))
  }
  step(1, 71.4pt, 130.6pt, arrow(52.8%, 71.8%, 60deg, castle-blue))
  step(2, 251.2pt, 130.6pt, arrow(56.3%, 85.3%, 160deg, inferno-red))
  step(3, 431pt, 130.6pt, arrow(21.8%, 35%, -60deg, rampart-green))
  rule(157.3pt)
  step(4, 80.4pt, 302.8pt, arrow(48.8%, 23.1%, -30deg, castle-blue))
  step(5, 255.7pt, 302.8pt, arrow(74.1%, 77.7%, 210deg, inferno-red))
  step(6, 431pt, 302.8pt, arrow(21.3%, 60.9%, 120deg, rampart-green))
  rule(329.5pt)
})

// Steps 7 to 9.
#let last-steps = block(width: 100%, height: 172.5pt, above: 0pt, {
  step(7, 80.4pt, 139.9pt, arrow(22.4%, 14.1%, -30deg, rampart-green), arrow(30.6%, 91.9%, 60deg, inferno-red), arrow(90.4%, 15.7%, -120deg, castle-blue))
  step(8, 249.3pt, 139.9pt, arrow(9.9%, 14.1%, -60deg, rampart-green), arrow(7.7%, 93.9%, 30deg, inferno-red), arrow(78%, 7.9%, -150deg, castle-blue))
  step(9, 418.1pt, 139.9pt, arrow(7.7%, 7.9%, -30deg, rampart-green), arrow(4.2%, 70.5%, 30deg, inferno-red), arrow(94.2%, 7.9%, -150deg, castle-blue))
  rule(172.5pt)
})
