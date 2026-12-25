#import "/lib/book.typ": *

#scenario(
  type: [Cooperative Scenario],
  title: [Wandering Dragons],
  image: "images/quiet_eye_of_the_dragon.png",
) <wandering-dragons>

#show: closer.with(per-language(100%, "text spacing"))

#columns(2, fill-page: false)[
  *Authors:* Niilo Salonen, Juhani Salonen

  _The dragons of this region have grown increasingly erratic and dangerous.
  You and your allies have decided that the time has come to end their threat once and for all.
  Beware, however -- some dragons have strayed from the Dragon Utopia and now roam the land.
  They will strike without hesitation if they feel threatened.
  Your mission is to slay all dragons in the area, both those guarding the Utopia and those wandering free._

  == Scenario Length

  10 Rounds

  == Player Setup

  *Player Count:* 2 or 3

  *Starting Resources:* 6~:gold:, 2~:building_materials:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - 2 × A "Few" of the cheapest :bronze: Units

  *Town Buildings:* :bronze: Dwelling, Citadel

  *Map Tile Pool:* Each player takes 1 random Far (II--III) Map Tile.

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tiles
  - P × Far (II--III) Map Tiles
  - 2P × Near (IV--V) Map Tiles
  - 1 × Center (VI--VII) Map Tile with Dragon Utopia

  == Victory Conditions

  Defeat the wandering dragons and flag the Dragon Utopia.

  == Timed Events

  *4th Round:*
  - Remove all Black Cubes from every Water Wheel and Windmill on the map.
  - The wandering dragons gain +1 to the movement dice roll this Round (see Additional Rules below).

  *8th Round:*
  - Repeat events of the 4th Round.

  == Additional Rules

  Randomly draw the following Neutral dragon Unit Cards into two *Dragon Decks*: Dragon Utopia (DU) and wandering dragons (WD):

  *Easy:*
  - DU: 2 × :azure:
  - WD: 2 × :golden: (+1~:golden: if 3 players)

  *Normal:*
  - DU: 2 × :azure:, 1 × :golden:
  - WD: 1 × :azure:, 1 × :golden: (+1~:golden: if 3 players)

  *Hard:*
  - DU: 3 × :azure:
  - WD: 1 × :azure:, 2 × :golden: (+1~:golden: if 3 players)

  *Impossible:*
  - DU: 3 × :azure:, 1 × :golden:
  - WD: 2 × :azure:, 1 × :golden: (+1~:golden: if 3 players)

  #next-column(spread: true)

  - The WD start at the center of the undiscovered Center Map Tile and are marked with a :morale_negative: token.
  - The WD *do not discover* Map Tiles they move through.
  - The WD move at the end of every Round. Roll 2 Attack Dice and add 1 to the result. On a result of:
    - *1 or more*, the WD move that amount of Fields toward the player asset (Hero, Town, or Settlement) that is closest to them.
    - *0*, the WD stay in place.
    - *--1*, the WD move one Field toward the DU.

  #next-column(spread: true)

  - If two or more player assets are equidistant, the WD prioritize 1)~Heroes, 2)~Towns and 3)~Settlements.
    If this does not resolve which direction the WD should move, roll a die to determine the target.
  - The WD attack if they reach a Field with a Hero, a Town, or a Settlement with a Hero.
    In this case, the battle is fought until the end without a chance for retreat.
    If the WD reach a Settlement without a Hero in it, remove the Faction Cube from it.
  - The WD may move through Blocked Fields but cannot end their movement on one.
  - The player who defeats the WD gains :morale_positive:.
  - *Obelisk:* Roll :treasure: and :resource: and resolve both.
]

#backdrop("art/fireball.png", x: 10.73cm, y: per-language(20.16cm, "y of the picture fireball"), width: 17.85cm, opacity: 7%)

#map("wandering_dragons_2p.png", width: 12.03cm, at: (13cm, per-language(15.49cm, "y of the picture wandering_dragons_2p")))[
  #caption-at(70.79%, 103.68%)[2-PLAYER SCENARIO]
]

#map("wandering_dragons_3p.png", width: 10.62cm, at: (7.2cm, per-language(21.99cm, "y of the picture wandering_dragons_3p")))[
  #caption-at(per-language(95.2%, "x of the 3-player map caption"), 58.51%)[3-PLAYER SCENARIO]
]
