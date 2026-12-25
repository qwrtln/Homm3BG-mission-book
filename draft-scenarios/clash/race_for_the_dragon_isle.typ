#import "/lib/book.typ": *
#scenario(
  type: [Clash Scenario],
  title: [Race for the Dragon Isle],
  image: "images/spells/haste.png",
  shift: 0.25em,
) <race-for-the-dragon-isle>

#columns(2, fill-page: false)[
  *Author:* Game kNight Plays

  *Source:* #link("https://discord.com/channels/740870068178649108/1248684870696304660")[Archon Studios Discord]

  _Slay the dragons, or die trying._

  == Scenario Length

  12 Rounds

  == Player Setup

  *Player Count:* 2--7

  *Starting Resources:* 15~:gold:, 4~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - 2 × A "Few" of the cheapest :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  *Map Tile Pool:* Each player takes 2 random Far (II--III) and 2 random Near (IV--V) Map Tiles (one with Obelisk and one without).

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tiles
  - 6 × Center (VI--VII) Map Tiles
  - \#F10 Far Map Tile

  == Victory Conditions

  First player to start their turn while controlling a Dragon Utopia wins the game. If two players control the two Utopias at the end of Round 12, those players draw Cards up to their :hand: Limit and engage in a final Combat. The winner of that Combat wins the game.

  == Defeat Conditions

  If no Dragon Utopia has been captured by the end of Round 12, all players lose.

  == Timed Events

  *4th Round:*
  - Remove all Black Cubes from the map.

  *8th Round:*
  - Remove all Black Cubes from the map.

  *12th Round:*
  - Remove all Black Cubes from the map.

  == Additional Rules

  Map:
  - The Obelisk Map Tile must be the final Tile each player discovers.
  - Turns are played simultaneously until the first player teleports to \#F10.
  - First player to teleport becomes the first player for the remainder of the game.
  - All players who teleport to \#F10 on the same turn as the first player (including the first player) lose all remaining :movement:.
  - Players cannot connect to another player's area.
  - Blocked Fields on Starting Tiles count as inactive two-way Portals.
  - The Obelisks on the Near Tiles are inactive two-way Portals.
  - Each Obelisk is guarded by a Level VI Combat. When a player defeats that Combat, both of that player’s Portals become active.

  Dragon Isle:
  - The Blocked \#F10 Field is a two-way Portal and a Sanctuary. Any number of players may occupy the Sanctuary simultaneously.
  - Players may teleport from \#F10 only to their own Town.
  - Draw only Dragons for :golden: and :azure: Units in Combats on the Dragon Isle.

  #next-column(spread: true)

  - Add 1 × :bronze: and 1 × :silver: Special Dragon Unit to all Level VII Combats.

  :bronze: Young Dragon :unit_ranged::
  - 3~:attack:, 1~:defense:, 3~:health_points:, 6~:initiative:
  - :permanent: Ignore the Combat penalty against adjacent Units.

  :silver: Mature Dragon :unit_flying::
  - 4~:attack:, 1~:defense:, 5~:health_points:, 8~:initiative:
  - :unit_attack: After the first attack, attack all other adjacent Units with 2~:attack:.
]

#backdrop("art/air_magic.png", x: 10.73cm, y: 18.12cm, width: 18.27cm, opacity: 10%)

#map("race-for-the-dragon-isle.png", width: 16.8cm, at: (10.5cm, 18.95cm))[
  #caption-at(36.31%, 107.15%)[DRAGON ISLE]
  #caption-at(80.36%, 107.15%)[PLAYERS' STARTING TILES]
]
