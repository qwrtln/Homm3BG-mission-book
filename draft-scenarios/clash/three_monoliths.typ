#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Three Monoliths],
  image: "images/skills/scouting.png",
) <three-monoliths>

#columns(2)[
  *Author:* arn

  _Three rival lords share a land where magic gates hurl travelers to the far side of the map and tunnels lead to an ancient Dragon Utopia.
  Whoever gathers the most glory in twelve weeks, or defeats both rivals in battle, rules them all._

  == Scenario Length

  12 Rounds

  == Player Setup

  *Player Count:* 3

  *Starting Resources:* 15~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Few" of the second cheapest :bronze: Units
  - A chosen Neutral :bronze: Unit matching the player's Faction

  *Town Buildings:* :bronze:~Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 3 × Starting (I) Map Tiles; *rotate them* so that their *blocked Fields* match the ones marked in the Scenario map layout
  - 6 × Far (II--III) Map Tiles
  - 3 × Near (IV--V) Map Tiles with Obelisks
  - 3 × Near (IV--V) Subterranean Map Tiles

  #next-column(spread: true)

  == Victory Conditions

  A player wins immediately by defeating each of the two rivals' Main Heroes at least once, in attack or in defense.
  Otherwise, after Round 12, the player with the most Victory Points (VP) wins.

  == Victory Points

  - Center Dragon Utopia: 7 / 6 / 5 VP for the 1st / 2nd / 3rd player to claim it (players who claim it in the same Round score the same)
  - Flagged Obelisk: 4 VP each
  - Every flagged Mine on IV--V Tiles: 3 VP
  - First win against a given rival's Main Hero: 3 VP

  On a tie, the player with more IV--V Mines wins.
  If still tied, the one with more Obelisks wins.

  == Additional Rules

  - Roll two Attack Dice to determine Player~1.
    The remaining players are numbered in a counterclockwise direction.
  - The first player changes every Round: Player 1 starts Round 1, Player 2 starts Round 2, and so on in player order.

  #backdrop("art/wyvern.png", x: 15.2cm, y: 24.1cm, width: 6.4cm, opacity: 15%, mirrored: true)

  #next-column()

  == Dragon Utopia

  - Place the Dragon Utopia Creature Bank Token right in the center of the map.
    Do not use a second Token of this type as a Creature Bank in this Scenario.
  - Dragon Utopia:
    - has no Difficulty Level
    - does not provide any :experience:
    - needs :movement: to extend the Combat
    - is guarded by 2~×~:golden:, 1~×~:silver:, 1~×~:bronze: Units
  - Every player visiting Dragon Utopia for the first time must fight the guards.
]

#backdrop("art/two_way_monolith.png", x: 15.8cm, y: 7.4cm, width: 11.1cm, opacity: 7%)

#map("three_monoliths_3p.png", width: 15.6cm, at: (10.5cm, 18.8cm), caption: [SCENARIO MAP LAYOUT])[
  #closed-edge((14.8%, 21.6%), (18.5%, 19.5%), (22.2%, 21.6%), (25.9%, 19.5%), (29.6%, 21.6%))
  #closed-edge((77.8%, 28.1%), (77.8%, 32.5%), (74.1%, 34.6%), (74.1%, 39.0%), (70.4%, 41.2%))
  #closed-edge((33.3%, 67.0%), (33.3%, 71.4%), (37.0%, 73.5%), (37.0%, 77.9%), (40.7%, 80.1%))
  #monolith-exit(22.2%, 17.4%, green)
  #monolith-entrance(66.7%, 56.3%, green)
  #monolith-exit(77.8%, 36.8%, sky-blue)
  #monolith-entrance(22.2%, 56.3%, sky-blue)
  #monolith-exit(33.3%, 75.7%, inferno-red)
  #monolith-entrance(44.4%, 17.4%, inferno-red)
  #monolith-entrance(60.6%, 85.4%, green)
  #monolith-entrance(69.1%, 85.4%, sky-blue)
  #monolith-entrance(77.6%, 85.4%, inferno-red)
  #monolith-exit(60.6%, 94.9%, green)
  #monolith-exit(69.1%, 94.9%, sky-blue)
  #monolith-exit(77.6%, 94.9%, inferno-red)
  #label(88%, 85.4%, size: 10pt)[Entrance]
  #label(85.2%, 94.9%, size: 10pt)[Exit]
]
