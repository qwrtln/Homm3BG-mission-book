#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Controlled Chaos],
  image: "images/spells/dimension_door.png",
) <controlled-chaos>

#columns(2)[
  *Author:* Laamakala

  _The fabric of reality ripples, tearing open unstable pathways across the islands.
  Scholars call it a localized temporal anomaly, but to the Lords of War, it is simply a playground of swift violence.
  Step through the rifts, claim the rogue magic of Pandora's Boxes, and embrace the beautiful chaos of the Monolith network._

  == Scenario Length

  This Scenario plays out over 10 Rounds.

  == Player Setup

  *Player Count:* 2--6

  *Starting Resources:* 5~:gold:, 6~:building_materials:, 4~:valuables:

  *Starting Income:* 15~:gold:, 4~:building_materials:, 3~:valuables:

  *Starting Units:*
  - 3 × A "Few" of :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - _P_ × Starting (I) Map Tiles
  - _P_ × Far (II--III) Map Tiles with Settlements of unused Factions
  - 1 + _P_ × Near (IV--V) Map Tiles for 2--3 players
  - 2 + _P_ × Near (IV--V) Map Tiles for 4 players
  - 3 + _P_ × Near (IV--V) Map Tiles for 5--6 players

  == Victory Conditions

  The game ends when any of the following conditions are met:
  - One player has, for every opponent, either defeated their Main Hero or captured their Faction Town at least once. _That player wins the game immediately._
  - At the end of Round 10.

  == Victory Points

  If no player has achieved an immediate victory, the player with the most Victory Points (VP) wins.
  - 1 VP for the first player to use a Monolith.
  - 2 VPs for each enemy Main Hero defeated.
  - 2 VPs for each enemy Town captured.

  == Timed Events

  *1st Round:*
  - All players may gain an Empowered Defense Statistic Card.

  *2nd Round:*
  - Search (3) :artifact:, :skill:, or :spellpower:.

  *3rd Round:*
  - Search (3) :artifact:, :skill:, :spellpower:, or your Deck, _and_ gain a Spell Scroll.

  *5th, 6th & 7th Rounds:*
  - The player(s) whose Main Hero has the least :experience: gain 1~:experience:.

  *8th Round:*
  - All players may Recruit and Reinforce one :silver: Unit for free.

  == Additional Rules

  - Players may use their Build Token to exchange Resources using the following rates:
    - 3~:gold: :arrows_gray: 2~:building_materials: :arrows_gray: 1~:valuables:
  - Once per Round, during your turn, you may spend 1~:valuables: to draw 2 Cards.
  - Each player may build the Mage Guild at any time for free, without spending their Build Token.
  - City Hall and Special Buildings cost half price: round the :gold: cost up and the :building_materials: and :valuables: costs down. // no-check-caps
  - After winning a Neutral Combat, gain 5~:gold: and draw Cards up to your :hand: Limit.
  - Control of a *Settlement* grants access to Units of its Faction.
  - When revealing a Near Map Tile, gain a Pandora's Box Card and place a Monolith to the Blocked Field on that Tile.
  - When using a Monolith for the first time, gain a Pandora's Box Card.
  - On the Center Island, every Level IV--VI Neutral Combat counts as 1 Level higher.
  - You may use Center (VI--VII) Map Tiles on the Center Island.
  - At the start of your Turn, you may remove 1 Black Cube from the Center Island.
  - After a Combat against another player's Main Hero:
    - The winner gains 2~:experience: and Searches~(4)~:artifact:.
    - The loser gains 1~:experience: and an Empowered Ability Token.
    - Both players draw Cards up to their :hand: Limit.
    - Both players gain :gold: equal to half the total :recruit: cost of their defeated Units, rounded down.
  - You may teleport your Main Hero to defend your Town by discarding 2 Cards.
  - After capturing an enemy Town, increase all incomes by one space.
  - Each Town is a two-way Monolith linked to the Monolith on its Island's Near Tile.
  - Each Near Tile has a two-way Monolith on its Blocked Field. This Monolith becomes active only after every Neutral Army on that Tile has been defeated.
  - Each Center Island Map Tile has a portal on its Blocked Field.
  - Assign a different Resource type to each Center Island Map Tile. When teleporting to the Center Island, roll 1~:resource: and teleport to the Map Tile matching the result.
  - Using a Monolith costs 1~:movement:.

  #v(1fr)

  #map("controlled_chaos.png", width: 70%, caption: [STARTING ISLANDS])

  #v(1fr)

  #map("controlled_chaos_center.png", width: 70%, caption: [CENTER ISLAND])
]
