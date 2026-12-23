#import "/lib/book.typ": *

#scenario(
  type: [Clash/Alliance Scenario],
  title: [Astral Run],
  image: "images/astral.png",
) <astral-run>

#columns(2)[
  *Author:* Laamakala

  _Every move could be your last. Every gate a~gamble. Glory belongs to the bold._

  == Scenario Length

  Up to 11 or 15 Rounds

  == Player Setup

  *Player Count:* 2--6

  *Starting Resources:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Pack" of chosen :bronze: Units
  - A chosen Neutral :bronze: Unit matching the player's Faction

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - _P_ × Starting (I) Map Tiles
  - 2#emph[P] × Far (II--III) Map Tiles
  - _P_ × Near (IV--V) Map Tiles
  - 6 × Near (IV--V) Map Tiles with an Obelisk
  - 1 × Center (VI--VII) Map Tile

  == Victory Conditions

  The game ends when any of the following conditions are met:
  - One player has flagged all 6 Obelisks. _That player wins the game immediately._
  - *4--6 players:* One player has defeated every opponent's Main Hero at least once. _That player wins the game immediately._
  - At the end of Round 15.

  == Victory Points

  If no player has achieved an immediate victory, the player with the most Victory Points (VP) wins.
  - 4 VPs for the first player to flag the Center VII Field.
  - 2 VPs for each enemy Main Hero defeated.
  - 1 VP for each flagged Obelisk.

  == Timed Events

  *4th Round:*
  - Remove all Black Cubes from the Map, except those on Learning Stones.

  *6th Round:*
  - Player(s) whose Main Hero has the least :experience:, Search (2) :artifact:.

  *8th Round:*
  - Repeat the event of Round 4.

  *10th Round:*
  - Player(s) whose Main Hero has the least :experience:, roll and resolve :resource: twice.

  *12th Round:*
  - Repeat the event of Round 4.

  == Additional Rules

  - The Blocked Field on the Map Tile in the center is not considered blocked.
  - *Sanctuary:* Search (2) your Deck. _Visitable once per Faction_.
  - *Obelisk:* Guarded by Level VI Neutral Units. Search (4) :skill-8:, :spellpower: or :artifact:. \ *First to Flag:* Gain Empowered Ability Token.
  - Each *blocked Field* adjacent to an Obelisk is a two-way Astral Gate, which only becomes active after that Obelisk has been visited.
  - *Astral Gate:* Cannot be entered from a different Map Tile. When a Hero enters an Astral Gate, they are teleported to the Astral Gate on the Near Tile directly opposite the Center Tile. If that Tile is undiscovered, that player immediately discovers it.
  - Gain 1~:experience: after a Combat against an enemy Main Hero, unless one of the players surrenders or retreats.

  #map("astral_run.png", width: 9.84cm, at: (6.44cm, 21.06cm))[
    #caption-at(43%, 105.5%, size: 11.96pt)[SCENARIO MAP LAYOUT]
  ]

  #next-column()

  - *Grail Token:* When gained, Search~(4) :artifact:. Your :hand: Limit is increased by 3.
  - *Level VII Settlement:* Reinforce one :silver: Unit for free and increase two incomes by 1 space.
  - *Random Town:* Gain 10~:gold:. You may recruit and reinforce one Faction Unit you defeated for half the :gold: cost.
  - *Dragon Utopia:* Take any Card from your Discard Pile. You may recruit one dragon you defeated for half its recruitment cost or gain 10~:gold:.
  - *11-Round game:* Remove _P_~×~Near #box[(IV--V)] Map Tiles and replace the Center #box[(VI--VII)] Tile with a Near #box[(IV--V)] Map Tile without an Obelisk.

  #map("astral_run_short.png", width: 9.53cm, at: (15.35cm, per-language(16.49cm, pl: 17.51cm, fr: 18.02cm)))[
    #caption-at(48.6%, 106.6%, size: 11.96pt)[SHORT GAME MAP LAYOUT]
  ]
]
