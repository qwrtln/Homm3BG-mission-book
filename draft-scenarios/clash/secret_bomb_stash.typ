#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Secret Bomb Stash],
  image: "images/spells/implosion.png",
) <secret-bomb-stash>

#columns(2, fill-page: false)[
  *Author:* NeuroN

  *Source:* #link("https://discord.com/channels/740870068178649108/1278750250722525203/1278750250722525203")[Archon Studios Discord]

  _Rumors speak of an abandoned bomb stash in this area.
  Use it to destroy your opponents.
  But be careful -- your enemies might already be one step ahead._

  == Scenario Length

  This Scenario is played over 8 Rounds, with up to 4 additional tie-breaking Rounds if needed.

  == Player Setup

  *Player Count:* 2--4, 6 Player FFA or 2vs2, 2vs2vs2, 3vs3 Alliance

  *Starting Resources:* 40~:gold:

  *Starting Income:* 20~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - 2 × A "Few" of the cheapest :bronze: Units
  - A "Few" of the cheapest :silver: Units

  *Town Buildings:* :bronze: Dwelling, :silver: Dwelling, Citadel, Mage Guild

  *Map Tile Pool:* None

  *Additional Bonus* (replaces Starting Bonus):
  - Search (4) the Artifact Deck and shuffle the Card into your M&M Deck.

  Before the start of the Scenario, instead of performing the usual Search (2) Spells twice, each player performs a Search (4) Spells once.
  *Players start at Level III* (before the start of the Scenario, instead of the usual Search (2) Abilities twice, each player performs a Search (4) Abilities once).

  == Map Setup

  - Center (VI--VII) Map Tile *must contain the Grail Field*.
  - Each Near Tile *must contain an Obelisk* (if that's not possible, treat Witch Huts as Obelisks).
  - Take the following Map Tiles and arrange them as shown in the Scenario map layout (*_P_* stands for the number of players):

  *For a 2- and 4-player Scenario:*
  - *_P_* × Starting (I) Map Tile
  - 4 × Near (IV--V) Map Tile
  - 1 × Center (VI--VII) Map Tile

  *For a 3- and 6-player Scenario:*
  - *_P_* × Starting (I) Map Tile
  - 6 × Near (IV--V) Map Tile
  - 1 × Center (VI--VII) Map Tile

  == Victory Conditions

  Deposit bombs (Grail) into the enemy Town to score Victory Points (VPs).
  The game lasts for 8 Rounds:
  - A player/alliance wins when they score 3 VPs. The Scenario ends immediately after a single player/alliance deposits their third bomb.
  - If no one scores 3 VPs by the end of the #plain("8th") Round, the player/alliance with the most VPs wins the Scenario.
  - If VPs are tied, the Scenario goes into sudden death. The first player/alliance to score a VP during the next 4 Rounds (9--12) wins the Scenario.

  #next-column(spread: true)

  - In any other situation, the game ends in a tie between the players with the most VPs.

  == Defeat Conditions

  Players lose if they don't score enough VPs within the designated number of Rurns.

  == Timed Events

  *Every Astrologers Proclaim Round:*
  - Each Hero gains +1~:movement:, except for the current bomb carrier.

  == Additional Rules

  During this Scenario:
  - Heroes cannot attack other players' Towns unless they are carrying the bomb.
  - Heroes cannot attack the bomb carrier from their Starting Town Field.
  - In Clash Mode with more than 2 players, the Town that was bombed most recently cannot be bombed again.

  *Center Tile:*
  - On the Center Tile, players can freely move through neutral combats of Level VI, as if they had the basic Pathfinding Ability (they can choose to fight there but don't have to, and cannot end their turn there without resolving the combat).
  - Level VII combat is ignored. The Hero that reaches the Grail space receives the bomb (Grail token). Place the Grail token under the bomb-carrying Hero's miniature.

  *The Bomb:*
  - The bomb carrier cannot gain extra :movement: from any Card, Town Building, Map Location, or any other effect.
  - If your other Hero or an allied Hero is adjacent to the bomb carrier, you can transfer the bomb to them.
  - If defeated, the bomb is placed on the space where the Hero was defeated and can be claimed by any other Hero by visiting that Field.
  - If held by the Main Hero:
    - If defeated, the Hero does not have to pay their opponent 5~:gold:, nor do they gain :morale_negative:.
  - If held by a Secondary Hero:
    - If defeated, the Hero is moved to the Town instead of being removed.
    - The Hero can use your M&M Deck during combat.

  *Obelisks:*
  - When first flagged, the Hero gains +1~:movement:.
  - On each visit (including the first), you can choose to either:
    - Move the visiting Hero to any other Obelisk already flagged by you (if that Obelisk is occupied by another Hero, your Hero cannot move there).
    - If the Hero carries the bomb, transfer the bomb to your other Hero (or any allied Heroes).

  *Scoring Victory Points (VPs):*

  A player/alliance earns 1 VP after winning a siege or entering the enemy Town while carrying the bomb.
  - After such an event, the victorious Hero is moved back to their own Town, and the Grail token is returned to the Grail space in the center. If any Hero is standing on that Field when the Grail is placed, they immediately become the bomb carrier.
  - The defending player does not lose control of their Town after losing the siege.

  You can track VPs by collecting Faction Cubes of your opponent's color or using a color not in use by any player.
]

#pagebreak()

#backdrop("art/implosion.png", x: 10.5cm, y: 12.85cm, width: 23.1cm, opacity: 10%)

#map("secret-bomb-stash-2p.png", width: 6.83cm, at: (6cm, 6.85cm))[
  #caption-at(50%, 115.53%)[2-PLAYER SCENARIO]
]

#map("secret-bomb-stash-3p.png", width: 7.96cm, at: (15cm, 6.85cm))[
  #caption-at(43.72%, 112.02%)[3-PLAYER SCENARIO]
]

#map("secret-bomb-stash-4p.png", width: 6.83cm, at: (5.5cm, 19.85cm))[
  #caption-at(57.32%, 110.74%)[4-PLAYER SCENARIO]
]

#map("secret-bomb-stash-6p.png", width: 9.1cm, at: (14.5cm, 18.85cm))[
  #caption-at(50%, 113.11%)[6-PLAYER SCENARIO]
]
