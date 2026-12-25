#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Arcane Artillery],
  image: "images/spells/precision.png",
) <arcane-artillery>

#columns(2)[
  *Author:* NeuroN

  *Source:* #link("https://discord.com/channels/740870068178649108/1279029213839626313")[Archon Studios Discord]

  _The ancient ruins are filled with arcane magic and technology, we must take control of them before our enemies can.
  Some pieces of arcane artillery are scattered around the ruins, they can help us kill the dragons resting in them._

  == Scenario Length

  12 Rounds

  == Player Setup

  *Player Count:* 2--6 (free-for-all or 2vs2, 2vs2vs2, 3vs3)

  *Starting Resources:* 10~:gold:, 6~:building_materials:, 1~:valuables:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Few" chosen :bronze: Units
  - A "Pack" of chosen :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  *Map Tile Pool:* Each player takes 1 random Far (II--III) Map Tile, which must contain a Settlement

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - If playing Alliance mode, alternate starting Tile placement such that allies do not start adjacent to each other.

  #next-column()

  *For a 2-player Scenario:*
  - 2 × Starting (I) Map Tiles
  - 4 × Near (IV--V) Map Tiles that contain an Obelisk. If not enough are available, treat Witch Huts as Obelisks
  - 1 × Center (VI--VII) Map Tile, which must contain the Dragon Utopia Field

  *For a 3-6 player Scenario:*
  - P × Starting (I) Map Tiles
  - 6 × Near (IV--V) Map Tiles that contain an Obelisk. If not enough are available, treat Witch Huts as Obelisks
  - 1 × Center (VI--VII) Map Tile, which must contain the Dragon Utopia Field

  == Victory Conditions

  First player to flag Dragon Utopia wins the Scenario.

  == Defeat Conditions

  At the end of the 12th Round, if the Dragon Utopia is not flagged by any player, all players lose the Scenario.

  #align(center, picture("art/prayer.png", width: 45%, opacity: 20%))

  == Timed Events

  *1st Round:*
  - 1st player gains :morale_negative: Token (for Necropolis, −1 to hand size :hand: this turn).
  - 2nd player gains +1~:movement:.
  - All the remaining players gain +1~:movement:, and :morale_positive: Token (for Necropolis, +1 to hand size :hand: this turn).

  *6th Round:*
  - Remove all Black Cubes from the map.

  == Additional Rules

  During this Scenario:
  - Heroes cannot enter starting Tiles other than their own.
  - A player may not use the Diplomacy Card to skip Combat on the Dragon Utopia Field.
  - Arcane Spikes are represented by Cubes not used by any player's Faction.
  - Each Obelisk can only be flagged by one player at a time.
  - Whenever an Obelisk is visited for the first time, the visiting player gains one Arcane Spike.
  - At the start of their turn, a player gains Arcane Spikes equal to the number of Obelisks they control.
  - _In Alliance Mode, add a Gold Unit for each extra alliance member to the Dragon Utopia fight (+1 when 2-people teams, +2 when 3-people teams)._

  #v(48pt)

  #next-column(spread: true)

  #align(center, picture("art/magic_arrow.png", width: 90%, opacity: 30%))

  *Players can spend Arcane Spikes during Combat to cast:*

  #game-table(
    narrow: true,
    height: per-language(8.15cm, "height of the spell table"),
    columns: (24%, 66%),
    title-cell: [Arcane Artillery],
    heights: per-language(1.8cm, "row heights of the spell table"),
    [1 Spike], [:activation-yellow: Deal 1~:damage-yellow: to \ the target Unit.],
    [2 Spikes],
      [:ongoing-yellow: As above, plus #box[reduce] the Unit's :defense-yellow: by 1 #box[until] the end of Combat.],
    [3 Spikes],
      [:ongoing-yellow: As above, plus the Unit has its special ability negated until the end of Combat.],
  )

  *Additionally:*
  - Arcane Artillery is considered to be a Spell of every school of magic of :empower: 0.
  - Arcane Artillery does not count toward your combat Round Spell limit.
  - Arcane Artillery ignores Units' Special Abilities.
  - Players can cast Arcane Artillery during combat involving opponent's Heroes *during the Neutral Unit's activation*.
  - Each player can cast only *one Arcane Artillery per combat Round*.
  - _In Alliance Mode, allies can cast Arcane Artillery on allied Unit's activation._
]

#pagebreak()

#backdrop("art/astrologers.png", x: 10.5cm, y: 13.58cm, width: 21cm, opacity: 7%)

#map("arcane_artillery_2p.png", width: 7.56cm, at: (5.7cm, 5.57cm), caption: [2-PLAYER SCENARIO])
#map("arcane_artillery_3p.png", width: 7.98cm, at: (5.7cm, 12.88cm), caption: [3-PLAYER SCENARIO])
#map("arcane_artillery_4p.png", width: 7.98cm, at: (14.7cm, 12.88cm), caption: [4-PLAYER SCENARIO])
#map("arcane_artillery_5p.png", width: 7.98cm, at: (5.7cm, 21.55cm), caption: [5-PLAYER SCENARIO])
#map("arcane_artillery_6p.png", width: 7.98cm, at: (14.24cm, 21.55cm), caption: [6-PLAYER SCENARIO])
