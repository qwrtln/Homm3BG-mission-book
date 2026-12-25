#import "/lib/book.typ": *

#scenario(
  type: [King of the Hill Scenario],
  title: [Trial by Combat],
  image: "images/crusader.png",
) <trial-by-combat>

#columns(2)[
  *Author:* Laamakala

  _There is no honor — only victory or death. The weak will fall, the strong will fight, and only one will rule._

  == Scenario Length

  8--10 Rounds

  == Player Setup

  *Player Count:* 2--4

  *Starting Resources:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Few" of the cheapest :silver: Units
  - A chosen Neutral :bronze: Unit matching the player's Faction

  *Town Buildings:* :bronze: Dwelling, Mage Guild

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tiles
  - 2P × Far (II--III) Map Tiles
  - P × Near (IV--V) Map Tiles with Obelisk adjacent to Center Map Tile
  - P × Near (IV--V) Map Tiles without Obelisk
  - 1 × Center (VI--VII) Map Tile. The center Field is "The Hill"

  == Victory Conditions

  When any player first flags "The Hill", each player, including the one who flagged it, gets two more full turns. After all players have completed their turns, the game ends, and the player who controls "The Hill" at that time wins. However, if "The Hill" has not been flagged by the start of Round 9, the first player to flag it during or after Round 9 immediately wins the game.

  == Timed Events

  *1st Round:*
  - All Heroes gain +1~:movement:.

  *2nd Round:*
  - Players may gain 10~:gold:, 4~:building_materials: or 2~:valuables:.

  *4th Round:*
  - Remove all Black Cubes from every Water Wheel, Windmill, Mystical Garden, Camp Fire, and Pandora's Box on the map.

  *7th Round:*
  - Repeat the Timed Event of Round 4.

  *8th Round:*
  - All Heroes gain +1~:movement:.

  == Additional Rules

  - All players gain income every Round.
  - The blocked Field on the Center Map Tile is a Magic Spring and does not count as blocked.
  - All Fields on the Center Map Tile are visitable once per Faction.
  - Players do not lose :gold: for losing or retreating from any Combat.
  - After winning Combat against another player’s Main Hero or Level VII Neutrals, you may recruit or reinforce one of your Units that was defeated (reduced to 0 hitpoints) during the battle, at no cost.
  - *Obelisk:* You may spawn your defeated Main Hero on an Obelisk you have flagged. _Flaggable for all players._
  - _Optional:_ At the beginning of each Round, roll two Attack Dice separately and apply the effect from the table below.

  #v(1fr)

  #game-table(
    title: [Battlefield Conditions],
    title-gap: 19.6pt,
    narrow: true,
    tier-size: 10pt,
    height: per-language(16.31cm, fr: 16.82cm, pl: 15.3cm),
    columns: (15%, 1fr),
    heights: per-language(
      (1.4cm, 1.4cm, 1.4cm, 1.4cm, 1.0cm, 1.4cm, 1.8cm, 1.4cm, 1.4cm),
      fr: (1.4cm, 1.4cm, 1.8cm, 1.8cm, 1.0cm, 1.4cm, 1.8cm, 1.4cm, 1.4cm),
      pl: (1.3cm, 1.3cm, 1.3cm, 1.3cm, 0.8cm, 1.3cm, 1.7cm, 1.3cm, 1.3cm),
    ),
    [\-1/\-1], [Dense Fog – All :unit_ranged-yellow: Units gain disadvantage.],
    [\-1/0], [Raining Ash – All :unit_flying-yellow: Units gain \-2~:initiative-yellow:.],
    [\-1/+1], [Scorching Earth – All :silver: and :golden: Units start Combat with 1~:damage-yellow:.],
    [0/\-1], [Sinking Mud – All :unit_ground-yellow: Units move one space less.],
    [0/0], [Clear Skies – No effect.],
    [0/+1], [Rocky Terrain – All :unit_ground-yellow: Units gain :defense-yellow: Token.],
    [+1/\-1], [Fey Trickery – Players Activate their Units in ascending order of Unit Initiative.],
    [+1/0], [Tail Wind – :unit_flying-yellow: Units gain +1 Movement.],
    [+1/+1], [Perfect Conditions – All :unit_ranged-yellow: Units gain advantage.],
  )

  #per-language(none, pl: v(-13pt))

  #v(-3.2pt)

  #next-column()

  - After winning a Neutral Combat, you may sacrifice 2~:bronze: Units to gain 1~:silver: Unit you defeated.
  - When a Main Hero is defeated, at the start of that player's next turn, they may Empower any Statistic Card from their M&M Deck, and Search (2) the :silver: Neutral Deck.

  #v(1fr)

  #map("trial_by_combat-2.4p.png", width: 100%, caption: [2/4-PLAYER SCENARIO])

  #v(1fr)

  #map("trial_by_combat-3p.png", width: 100%, caption: [3-PLAYER SCENARIO])
]
