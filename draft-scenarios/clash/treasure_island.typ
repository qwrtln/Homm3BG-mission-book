#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [The Battle for Treasure Island],
  image: "images/azure_dragon.png",
  lines: 2,
) <treasure-island>

#columns(2)[
  *Author:* 2Liggett2Quit

  *Source:* Community Scenarios

  _You wake to a clear, bright morning on your normally mist-shrouded island. You're not quite sure what's going on -- or that there were so many other islands around here -- but that big island looks shiny. And you're not going to let anyone else have it._

  == Scenario Length

  This Scenario plays out over 12 Rounds.

  == Player Setup

  *Player Count:* 2--6

  *Starting Resources:* 10~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Few" of the most expensive :bronze: Units
  - A "Pack" of the cheapest :bronze: Units

  *Town Buildings:*
  - :bronze: Dwelling
  - Citadel

  *Additional Bonus:* Each player may gain a War Machine of their choice at no cost.

  #next-column()

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tile
  - (P + 1) × Near (IV--V) Map Tile, all of which must contain an Obelisk
  - (2P + 5) × Far (II--III) Map Tile
  - 1 × Center (VI--VII) Map Tile, which must contain the Dragon Utopia

  *NOTE:* The only island without a Starting (I) Map Tile is Treasure Island. The central Tile of Treasure Island begins the game face up as shown in the Scenario map layout - it should be a Near (IV--V) Map Tile with an Obelisk in the center (ignore the Map Tile shown in the diagram).

  == Victory Conditions

  To win the Scenario, all other Players must be defeated. If only 2 Players remain at the end of Round 12, each Player draws up to their :hand:, takes any desired Town Actions, and fight a final Combat to determine the winner.

  == Defeat Conditions

  If your town is captured and you cannot recapture it within two of your Turns, you are removed from the game.

  If there are three or more Players remainings at the end of 12th Round, all Players lose the Scenario.

  == Timed Events

  *4th Round:*
  - Remove all Black Cubes from every Water Wheel, Windmill, Mystical Gardens, and Fountains of Youth on the map.

  *6th Round:*
  - If any Near (IV--V) Map Tiles are face down, reveal them. Players whose Starting (I) Map Tile is closest to each Near (IV--V) Map Tile may choose its orientation.

  *8th Round:*
  - Repeat events of Round 4.

  == Additional Rules

  During this Scenario:
  - When a player Visits an Obelisk, they may choose to teleport to any other revealed Obelisk. If an Obelisk is not visible, it cannot be teleported to. Teleporting does not cost any :movement:.
  - Travel between islands is not possible other than Obelisks; e.g. Dimension Door, Angel Wings, and similar effects may not be used to travel between islands.
  - Place a Black Cube on all empty Fields on Treasure Island as Tiles are revealed. The first Hero to visit an empty Field with a Black Cube may remove the Black Cube in order to roll 1~:treasure: or 1~:resource:.
  - The first time a Player defeats the Dragon Utopia in Neutral Combat, they may Recruit any defeated Neutral Unit for half its Recruitment cost. Place a Faction Cube on the Dragon Utopia to indicate Players that have taken this action.
  - Players may defend their Starting Town with their army when it is attacked regardless of where they are on the map. They may not use their Deck of Might and Magic unless they :pay-8: 15~:gold:.
  - If a Player's Town is captured by an Enemy Hero, the Player does not receive Resources during Resource Rounds unless they recapture their Town. They may take all other Town Actions as normal.
  - If a Player captures an Enemy Player's Starting Town, treat it as a Settlement; you may gain the same bonus as capturing a Settlement, but may not use the Walls, Gate, or Arrow Tower Cards if defending that Field.

  #v(1fr)

  #framed(picture("art/arrow_tower_short.jpg", width: 100%))

  #v(3.2pt)
]

#pagebreak()

#backdrop("art/scholar.png", x: 10.5cm, y: 14.85cm, width: 18.9cm, opacity: 7%)

#map("TreasureIsland_6p.png", width: 18cm, at: (10.5cm, 14.47cm), caption: [2+ PLAYER SCENARIO])
