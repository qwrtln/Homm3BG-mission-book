#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Blood for Ore],
  image: "images/mines.png",
) <blood-for-ore>

#columns(2)[
  *Author:* Laamakala

  _No diplomacy. No allies. Only pickaxes and blades — and neither rests for long._

  == Scenario Length

  This Scenario plays out over 8-10 Rounds.

  == Player Setup

  *Player Count:* 4

  *Starting Resources:* 10~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Pack" of chosen :bronze: Units

  *Town Buildings:*
  - Mage Guild

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 4 × Starting (I) Map Tiles
  - 8 × Far (II--III) Map Tiles
  - 5 × Near (IV--V) Map Tiles

  == Victory Condition

  When a player captures their 6th mine or settlement, all players -- including that player -- take one final turn. After those turns, or at the end of Round 10 (whichever comes first), the game ends. The player controlling the most mines and/or settlements wins. In case of a tie, the tied player with most :gold: wins.

  == Timed Events

  *2nd Round:*
  - Each Player may Empower one Statistic Card from their Hand.

  *3rd, 5th and 7th Round:*
  - Remove all Black Cubes from the Map except from Learning Stones.

  == Additional Rules

  - A Secondary Hero starting their turn on I or II--III Map Tile gains +1~:movement:.
  - *Obelisk:* Choose one adjacent Visitable Field and gain its reward.
  - *Sanctuary:* Choose 1~:spellpower: from your M&M Deck and add it to your hand, then reshuffle your Deck. _Visitable once per Faction._

  #v(1fr)

  #map("blood_ore.png", width: 93%, caption: [SCENARIO MAP LAYOUT])

  #v(1fr)
]
