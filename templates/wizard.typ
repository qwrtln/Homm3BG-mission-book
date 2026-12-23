#import "/lib/book.typ": *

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

  == Additional Rules

  - ...
]

// Name your map in assets/maps/ and remove the // signs:
// #map("your_map.png", width: 12.6cm)
