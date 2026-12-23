#import "/lib/book.typ": *

// Copy this file to draft-scenarios/coops/, clash/ or alliances/ and replace every "..."
// How to register the Scenario: docs/scenarios.md. What the commands do: docs/typst.md.

#scenario(
  type: [Cooperative Scenario],
  title: [...],
  image: "images/title.png",
) <your-scenario>

#columns(2)[
  *Author:* ...

  _... 1--2 two paragraphs to set the story ..._

  == Scenario Length

  ... Rounds

  == Player Setup

  *Player Count:* ...

  *Starting Resources:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Starting Income:* A~:gold:, B~:building_materials:, C~:valuables:

  *Starting Units:*
  - A "Few" :bronze: ...
  - A "Pack" of :silver: ...
  - :golden:
  - :azure:

  *Town Buildings:* :bronze: Dwelling ...

  *Map Tile Pool:* Each player takes X [random] Near/Far Map (A--B) Tiles ...

  *Additional Bonus:* Choose one of the following options:
  - ...

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - W × Starting (I) Map Tile
  - X × Far (II--III) Map Tile
  - Y × Near (IV--V) Map Tile
  - Z × Center (VI--VII) Map Tile

  == Victory Conditions

  ...

  == Defeat Conditions

  ...

  == Timed Events

  *2nd Round:*
  - ...
  - ...

  // If there are overlapping events, follow the structure below, in chronological order:
  //
  // *7th and 8th Rounds:*
  // - ...
  //
  // *9th Round:*
  // - Repeat Timed Events of Round 6.
  //
  // *10th Round:*
  // - Repeat Timed Events of Rounds 7 and 8.

  == Additional Rules

  - ...
]

// Remove the // signs if you need a table for the strength of Units or other values.
// The first cell of each row is its label.
//
// #game-table(
//   title: [... title ...],
//   columns: (17%, 1fr, 1fr),
//   header: ([], [Column 1 name], [Column 2 name]),
//   [Row 1 name], [:bronze: :silver: :golden: :azure:], [... other stuff ...],
//   [Row 2 name], [:bronze: :silver: :golden: :azure:], [... other stuff ...],
// )

// Remove the // signs and name your map in assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)
