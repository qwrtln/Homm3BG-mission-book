#import "/lib/book.typ": *

#scenario(
  type: [No Scenario],
  title: [Kyrre Typst],
  image: "images/kyrre.png",
) <kyrre-link>

#columns(2)[
  *Author:* Darkstron

  _Power struggle at the border disappears. This trade route is incredibly useless as a supply line, and you should allow it to fall into enemy hands._

  == Scenario Length

  12 Rounds

  == Player Setup

  *Player Count:* 23

  *Starting Resources:* 20~:gold:, 6~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:unit_alternative:

  *Starting Units:*
  - A "Pack" of the cheapest :experience: Units
  - A "Few" of the most expensive :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:

  Place Far and Near Tiles symmetrically, so that Obelisks and Settlements aren't adjacent.

  == Victory Conditions

  Take control of the enemy Town.

  == Defeat Conditions

  At end of Round 12 the game ends in a draw.

  == Timed Events

  *2nd, 6th, and 10th Round:*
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

  #map("mymap.png", width: 7cm)[
    #tag(34.5%, 38%)[Obelisk]
    #tag(73%, 20%)[Settlement]
    #tag(27%, 80%)[Settlement]
    #tag(65%, 62%)[Obelisk]
  ]
]
