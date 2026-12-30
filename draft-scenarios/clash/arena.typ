#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Arena],
  image: "images/spells/bloodlust.png",
) <your-scenario>

#columns(2)[
  *Author:* arn

  _Four lords enter the Arena, where the Grail waits behind still waters at its heart. But the Arena crowns only conquerors: defeat two rivals, and the land is yours._

  == Scenario Length

  12 Rounds
  == Player Setup

  *Player Count:* 4

  *Starting Resources:* 15~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Pack" of the cheapest :bronze: Units
  - A "Few" of the most expensive :bronze: Units

  *Town Buildings:* :bronze:~Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 4 × Starting (I) Map Tiles
  - 8 × Far (II--III) Map Tiles
  - 4 × Near (IV--V) Map Tiles
  - 4 × Near (IV--V) Sea Map Tiles
  - 1 × Center (VI--VII) Map Tile (a Tile with Grail Field)

  == Victory Conditions

  A player wins by *defeating two different rivals* _(When a player earns their second victory, finish the current Round. Players who have not yet taken their turn this Round still play and may also earn their second victory. A player keeps both victories even if they are defeated later in the same Round.)_.

  If more than one player has two victories at the end of that Round:

  1. The player who defeated more different rivals wins.

  2. If still tied, the holder of the Grail wins.

  3. If no tied player holds the Grail, the tied player who defeated the other in a direct battle wins.

  Otherwise, the tied players share the victory.

  == Additional Rules

  - The first player changes every Round: Player 1 starts Round 1, Player 2 starts Round 2, and so on in player order
  - The Grail Field:

    - has no Level (the battle can't be skipped)

    - does not provide any :experience:

    - needs :movement: to extend the battle

    - is guarded by 2~:golden:, 1~:silver:, 1~:bronze: Neutral Units
  - A player who defeats the Grail's guards in the centre of the VI–VII Tile gains 18~:gold:
  - At the start of a battle against another Hero, the Grail holder may draw 1 Card from the Might & Magic Deck
  - If the Grail holder loses a battle against another Hero, he gives the Grail to the winner
  - If the Grail holder loses or retreats from a battle against neutral Units, he must leave the Grail token on that Field
  - When a player's main Hero is defeated and returns to their town, that Hero gains +1 :movement: on their next turn
]

#map("arena_4p.png", width: 15.6cm, at: (10.5cm, 16cm), caption: [4-PLAYER SCENARIO])
