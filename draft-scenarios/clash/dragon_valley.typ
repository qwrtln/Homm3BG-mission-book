#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Dragon Valley],
  image: "images/dragon.png",
) <dragon-valley>

#columns(2)[
  *Author:* Laamakala

  _A valley of secrets long forgotten. Its heart belongs to the beasts of old. Fight for power, claim the land, or perish like those before you._

  == Scenario Length

  This Scenario plays out over 13 Rounds.

  == Player Setup

  *Player Count:* 2 -- 4

  *Starting Resources:* 14~:gold:, 2~:building_materials:, 0~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Few" of the cheapest :silver: Units

  *Town Buildings:*
  - Each player may build the :building_special_tent: building at a discount of 2~:gold: and 2~:building_materials:, *or* gain 3~:gold:.
  - Citadel and lose 4~:gold:, *or* \
    Mage Guild and gain 2~:valuables:.

  *Map Tile Pool:* Each player takes 3 Far (II–III) Map Tiles.

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tile
  - 2P × Near (IV–V) Map Tiles
  - 1 × Center (VI–VII) Map Tile with a Dragon Utopia
  - P × Center (VI–VII) Map Tiles

  *Additionally, for 4 players:*
  - 1 × Center (VI–VII) Map Tile with a Dragon Utopia

  == Victory Conditions

  The game ends when any of the following conditions are met:
  - *4 players:* One player has defeated every opponent's Main Hero at least once. _That player wins the game immediately._
  - One player has conquered both Dragon Utopias. _That player wins the game immediately._

  If at the end of Round 13 no player has achieved an immediate victory, the player controlling a Dragon Utopia wins.
  If different players control the two Utopias, they each draw Cards up to their :hand: Limit and engage in a final Combat -- the winner is the victor.
  If no one controls a Dragon Utopia, all players lose.

  == Timed Events

  *2nd Round:*
  - Each player may Search~(3) their M&M Deck after drawing Cards to their :hand: Limit.

  *4th Round:*
  - Remove all Black Cubes from the Map.

  *8th Round:*
  - Remove all Black Cubes from the Map.

  *End of 10th Round:*
  - Player(s) whose Main Hero has the least :experience: roll and resolve :resource: twice.

  == Additional Rules

  - Level VII Neutral Combats cannot be skipped.
  - *Defeated Main Hero:* On your next Turn, gain +1~:movement: and Empower one Defense Statistic Card from your M&M Deck.
  - After any Combat draw 1 Card.
  - After a Combat against another player's Main Hero, draw 4 Cards.
  - *Obelisk:* Gain 1~:damage: Token. You may place the :damage: Tokens on any dragon during Combat.
  - *Grail Token:* Search (5) :artifact:. *Start of your Turn:* Gain a :morale_positive: Token and 5~:gold:. Both Main and Secondary Heroes may pick up the Grail Token.
  - Level VII *Settlements/Random Town*: Increase all incomes by 1 space, Draw 2 Cards and gain +1~:movement:.
  - *Dragon Utopias* are guarded only by dragons.
  - Upon flagging a *Dragon Utopia*, choose one option and then put a Black Cube:
    - Gain 10~:gold: and sacrifice any number of Units, then recruit one of the defeated dragons at a discount equal to the total recruitment cost of the sacrificed Units (to a minimum of 0~:gold:).
    - Gain 20~:gold: and Search (3) :spellpower: or (3) :artifact:.

  #v(1fr)

  #map("dragon-valley-2p.png", width: 78%, caption: [2-PLAYER SCENARIO])

  #next-column()

  - When a *Secondary Hero* is recruited, you gain an additional Empowerment and one of each: Attack, Defense, and Power Statistic Cards, and a Magic Arrow. These may only be used by your Secondary Hero.
  - When a Secondary Hero starts their turn on a I or II--III Map Tile, they gain +1~:movement:.

  #v(1fr)

  #map("dragon-valley-3p.png", width: 78%, caption: [3-PLAYER SCENARIO])

  #v(1fr)

  #map("dragon-valley-4p.png", width: 115%, shift: -12pt, caption: [4-PLAYER SCENARIO])
]
