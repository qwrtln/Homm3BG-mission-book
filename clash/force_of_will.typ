#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Force of Will],
  image: "images/spells/berserk.png",
) <force-of-will>

#columns(2)[
  *Author:* Shakajiub

  *Source:* #link("https://discord.com/channels/740870068178649108/1237891632448278618")[Archon Studios Discord]

  _Wild Dragons are terrorizing the countryside.
  Farmers are unable to grow their crops in peace, caravans are scared to move their goods.
  You must strike at their core and defeat the beasts.
  If by nothing else, then by sheer force of will._

  == Scenario Length

  10 Rounds

  == Player Setup

  *Player Count:* 2 or 3

  *Starting Resources:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - 2 × A "Few" of the cheapest :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  *Map Tile Pool:* Each player takes 1 random Far (II--III) Map Tile

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:

  *For a 2-player Scenario:*
  - 2 × Starting (I) Map Tiles
  - 2 × Near (IV--V) Map Tiles
  - 4 × Far (II--III) Map Tiles
  - 1 × Center (VI--VII) Map Tile, which must contain the Dragon Utopia Field

  #per-language(next-column(spread: true), "break before 'For a 3-player Scenario:'")

  *For a 3-player Scenario:*
  - 3 × Starting (I) Map Tiles
  - 3 × Near (IV--V) Map Tiles
  - 6 × Far (II--III) Map Tiles
  - 1 × Center (VI--VII) Map Tile, which must contain the Dragon Utopia Field

  == Victory Conditions

  To win the Scenario, a Hero must Flag the Dragon Utopia Field.

  == Defeat Conditions

  At the end of the 10th Round, if there is no winner, all players lose the Scenario.

  == Timed Events

  *4th and 8th Rounds:*
  - Remove all Black Cubes from every Water Wheel and Windmill on the map.

  *5th and 9th Rounds (2-player Scenario only):*
  - The second player gains 1~:movement:.

  == Additional Rules

  During this Scenario:
  - When a player Visits an Obelisk, they roll 2~:treasure: and choose one to resolve.
  - A player may not use the Diplomacy Card to skip Combat on the Dragon Utopia Field.

  #next-column(spread: true)

  - When a Hero moves to the Dragon Utopia Field, they must fight, depending on chosen difficulty, the following number of Neutral Units:
    - *Easy:* 1 × :azure:, 2 × :silver:, 1 × :bronze:
    - *Normal:* 1 × :azure:, 1 × :golden:, 2 × :silver:
    - *Hard:* 1 × :azure:, 3 × :golden:
    - *Impossible:* 2 × :azure:, 2 × :golden:
  - Follow these steps when Combat begins against Neutral Units at the Dragon Utopia:
    - Place up to 4 of your Unit Cards freely onto the center row of the Combat Board.
    - The enemy player controlling the Neutral Units places each Neutral Unit in each of the 4 corners of the Combat Board.

  #map("force-of-will-2p.png", width: 8.5cm, at: (15.5cm, per-language(9.71cm, "y of the picture force-of-will-2p")))[
    #caption-at(50%, 107.34%)[2-PLAYER SCENARIO]
  ]

  #map("force-of-will-3p.png", width: 11.47cm, at: (8.5cm, per-language(20.71cm, "y of the picture force-of-will-3p")))[
    #caption-at(50%, 104.23%)[3-PLAYER SCENARIO]
  ]
]
