#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Three Monoliths],
  image: "images/skills/scouting.png",
) <your-scenario>

#columns(2)[
  *Author:* arn

  _Three rival lords share a land where magic gates hurl travelers to the far side of the map and tunnels lead to an ancient Dragon Utopia. Whoever gathers the most glory in twelve weeks, or defeats both rivals in battle, rules them all._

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
  - 3 × Starting (I) Map Tiles
  - 3 × Far (II--III) Map Tiles
  - 3 × Near (IV--V) Map Tiles with Obelisks
  - 3 x Near (IV--V) Subterranean Map Tiles
  == Victory Conditions

  A player wins immediately by defeating each of the two rivals’ main Heroes at least once, in attack or in defense. Otherwise, after Round 12, the player with the most victory points wins:

  1. Center Dragon Utopia : *7 / 6 / 5 VP* for the *1st / 2nd / 3rd* player to claim it (players who claim it in the same Round score the same)
  
  2. Flagged Obelisk: *4 VP* each

  3. Mine on a IV-V Tile you hold a flag on at game end: *3 VP* each

  4. First win against a given rival’s main Hero: *3 VP*

  On a tie, the player with more IV-V mines wins; if still tied, the one with more obelisks wins.

  == Additional Rules

  - The first player changes every Round: Player 1 starts Round 1, Player 2 starts Round 2, and so on in player order
  - Roll two attack dice to determine Player 1, the remaining players are numbered in a counterclockwise direction
  - Place the Dragon Utopia Creature Bank token right in the centre of the map; do not use a second token of this type as a creature bank in this Scenario
  - Dragon Utopia:

    - has no Level

    - does not provide any experience

    - needs MP to extend the battle

    - is guarded by 2x :golden:, 1x :silver:, 1x :bronze: Units
  - Every player visiting Utopia for the first time must fight the guards
]

#pagebreak()
#map("three_monoliths_3p.png", width: 15.6cm, at: (10.5cm, 10cm), caption: [3-PLAYER SCENARIO])
