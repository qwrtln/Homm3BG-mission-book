#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Dragnarøk],
  image: "images/spells/blind.png",
) <dragnarok>

#columns(2, fill-page: false)[
  *Author:* Da

  *Source:* #link("https://discord.com/channels/740870068178649108/1161571991732625468")[Archon Studios Discord]

  _The ancient dragons have awoken from their septcentennial slumber, unleashing chaos upon Erathia. Age-old enemies must set aside centuries of conflict to confront the draconic threat, lest they see the continent consumed by fire._

  == Scenario Length

  12 Rounds

  == Player Setup

  *Player Count:* 4

  *Starting Resources:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - 2 × A "Pack" of the cheapest :bronze: Units
  - A "Few" of the most expensive :bronze: Units

  *Town Buildings:* :bronze: Dwelling, Mage Guild _(Do not gain "When Built" bonus)_

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 4 × Starting (I) Map Tiles
  - 8 × Far (II--III) Map Tiles
  - 8 × Near (IV--V) Map Tiles
  - 2 × Center (VI--VII) Map Tiles with Dragon Utopia

  == Victory Conditions

  The game ends at the end of a Round when either of these conditions is met:
  - Both Dragon Utopias have been flagged.
  - One player has defeated every opponent's Main Hero at least once.

  == Defeat Conditions

  If no Victory Condition has been met by the end of Round 12, all players lose.

  == Victory Points

  The player with the most Victory Points (VP) wins.
  - 4 VP for winning Combat in a Dragon Utopia
  - 3 VP for each enemy Main Town captured _once per enemy_
  - 2 VP for each enemy Main Hero defeated

  In case of a tie, the tied players draw Cards to their :hand: Limit and engage in a final Combat. The winner of that Combat wins the game.

  == Timed Events

  *1st Round:*
  - All Heroes gain +1~:movement:

  *6th Round:*
  - Remove all Far (II--III) Map Tiles.

  *9th Round:*
  - Remove all Near (IV--V) Map Tiles.

  #next-column(spread: true)

  *11th Round:*
  - Remove all Starting (I) Map Tiles.

  == Additional Rules

  - Players may not recruit Secondary Heroes.
  - Players may use their M&M Deck while paying to defend their Town.
  - If a Hero stands on a removed Tile, move them to the nearest revealed Field and reduce their lowest :initiative: Unit's :health_points: to 0.
    That player suffers \-1~:movement: this Round.
  #next-column()

  - *Obelisk:* Roll 1~:resource: or :treasure:.
  - *Dragon Utopia:* Draw Cards up to :hand: Limit, gain 10~:gold:, 1~:valuables: and Search (2) :artifact: twice.
  - When Tiles are removed, reduce any income provided by mines or settlements on that Tile.
  - Remove "Astrologers proclaim week of the Magic Tortoise" from the Astrologers Proclaim Deck.
]

#backdrop("art/meteor_shower.png", x: 9.23cm, y: 16.96cm, width: 23.1cm, opacity: 7%)

#map("dragnarok.png", width: 13.5cm, at: (10.43cm, 18.2cm))
