#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Chain Link],
  image: "images/shackles_of_war.png",
) <chain-link>

#columns(2)[
  *Author:* NeuroN

  _Power struggle at the border escalates. This trade route is incredibly important as a supply line, and you cannot allow it to fall into enemy hands._

  == Scenario Length

  12 Rounds

  == Player Setup

  *Player Count:* 2

  *Starting Resources:* 20~:gold:, 6~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Pack" of the cheapest :bronze: Units
  - A "Few" of the most expensive :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 2 × Starting (I) Map Tiles
  - 4 × Far (II--III) Map Tiles, 2 of which must contain a Settlement
  - 4 × Near (IV--V) Map Tiles: 2 with an Obelisk, 2 with a Settlement
  - 1 × Center (VI--VII) Map Tile with a Grail

  Place Far and Near Tiles symmetrically, so that Obelisks and Settlements aren't adjacent.

  == Victory Conditions

  Take control of the enemy Town.

  == Defeat Conditions

  At end of Round 12 the game ends in a draw.

  == Timed Events

  *2nd, 6th and 10th Rounds:*
  - The 2nd player gains 1~:movement:

  == Additional Rules

  - At the start of each Resource Round, choose either extra 1~:valuables: or 2~:building_materials:.
  - You don't need to pay :gold: to defend your Town and can use Cards during siege.
  - Once your Main Hero reaches Level V, all your Heroes gain +1~:movement: at the start of every Turn.
  - When visiting an Obelisk, choose one:
    - Remove a Card from your hand
    - Gain :morale_positive:
    - Gain 1~:movement:
  - After winning a combat on the Grail Field, you may recruit one of the Units you just defeated for free.

  #map("chain_link.png", width: 9.35cm, at: (15cm, per-language(24.57cm, "y of the picture chain_link")))[
    #tag(34.5%, 38%)[Obelisk]
    #tag(73%, 20%)[Settlement]
    #tag(27%, 80%)[Settlement]
    #tag(65%, 62%)[Obelisk]
  ]
]
