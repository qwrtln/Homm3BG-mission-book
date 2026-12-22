#import "/lib/book.typ": *

// Copy this file to draft-scenarios/campaigns/ and replace every "..."
// How to register the Scenario: docs/scenarios.md. What the commands do: docs/typst.md.

// Only the first Scenario of a campaign has the line "campaign:". It is the name
// that stands above the Scenarios of the campaign in the table of contents.
#scenario(
  type: [Campaign name],
  title: [1\. Scenario name],
  image: "images/title.png",
  campaign: [Campaign name],
) <your-scenario>

#columns(2)[
  *Author:* ...

  == Scenario Length

  ... Rounds

  == Player Setup

  *Faction:* ...

  *Faction Hero:* ...

  *Starting Resources:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Starting Income:* A~:gold:, B~:building_materials:, C~:valuables:

  *Starting Units:*
  - A "Few" :bronze: ...
  - A "Pack" of :silver: ...
  - :golden:
  - :azure:

  *Town Buildings:* :bronze: Dwelling ...

  *Bonus:* Choose one of the following options:
  - ...

  == AI Hero Setup

  *Faction:* ...

  *Enemy Army:* ...

  *Enemy Deck:* ...

  *Enemy Spell Deck:* ...

  *Enemy Skills:* ...

  *Special:* ...

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:

  *X × Starting (I) Map Tile*
  - ... additional constraints ...

  *Y × Far (II--III) Map Tile*

  *Z × Near (IV--V) Map Tile*

  == Heroes Placement

  ... describe how your and enemy Heroes will be placed ...

  == Victory Conditions

  ...

  == Defeat Conditions

  ...

  == Timed Events

  // Unless you have a rich and non-linear story, write it under specific Rounds here.
  // Otherwise write it in "The Story" at the end, and refer to it.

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

  During this "... Faction ..." Campaign Scenario, the following rules apply:
  - ...
]

#pagebreak()

// The last page before the story uses "fill-page: false": its two columns become equally
// long and leave space for the map below them.
//
// #columns(2, fill-page: false)[
//   ... your content that overflows to the second page ...
// ]

// Remove the // signs and name your map in assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)

#pagebreak()

#columns(2)[
  == The Story

  ... put your immersive story here ...
]
