#import "/lib/book.typ": *

#scenario(
  type: [Alliance/Clash/Solo Scenario],
  title: [Gold Rush],
  image: "images/gold-mine.png",
) <gold-rush>

#columns(2)[
  *Author:* farmaazon

  *Source:* #link("https://discordapp.com/channels/740870068178649108/1344400556717768865/1344400556717768865")[Archon Studios Discord]

  _Your liege, engaged in costly wars in distant lands, has tasked you with extracting as much wealth as possible from this region. More importantly, you must find the legendary Grail to secure his ultimate victory._

  == Scenario Length

  This Scenario is played over 13 Rounds.

  == Player Setup

  *Player Count:* 1, 2 or 4 (Alliance variant)

  *Starting Resources:* 15~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Pack" of chosen :bronze: Units
  - A "Few" of the cheapest :silver: Units

  *Town Buildings:* :bronze: Dwelling, Citadel

  *Map Tile Pool:* Each player takes 2 Far (II--III) Map Tiles.

  #align(center, picture("art/town_portal.png", width: 70%, opacity: 20%))

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - _P_ × Starting (I) Map Tile
  - _P_ × Far (II--III) Map Tile, each containing settlements
  - (_P_ + 1) × Near (IV--V) Map Tile: N1 and _P_ containing an Obelisk
  - 2 × Center (VI--VII) Map Tile (C2 and \#C1#footnote[If you do not have the Tower expansion, you may use C1 instead of \#C1, with two changes: the _Dragon Utopia_ is treated as a Settlement, and the _Warrior's Tomb_ is protected by Neutral Units instead of the Shrine. All special rules related to \#C1 should then be applied to C1.])

  == Additional Rules

  - Before the game, remove all Cards that grant resources (including those with resource granting as one of the options) from their respective Decks, and form a *Resource Cards* pool. These Cards will be available at specific locations throughout the Scenario. If any of these Cards is removed from the game, it goes back to the pool.
  - Lord Haart's starting _Estates_ Ability is replaced with _Scouting_.
  - At the start of certain Rounds, players must send a *tranche* to their lieges. The tranche value is expressed in :gold:, but may be partially or entirely paid in other resources using these exchange rates: 1~:building_materials: equals 2~:gold: and 1~:valuables: equals 4~:gold:, with no change given. In Alliance mode, allied players collectively pay a single tranche. Any player or team unable to pay loses the game immediately.
  - The difficulty of all Fields on the \#C1 Tile is lowered by one Level (effectively making it a "V-VI" Tile).
  - Certain locations have special rules, typically allowing players to acquire *Resource Cards* -- refer to the table below.
  - When defeating an enemy Main Hero, the victorious player may, instead of taking #box[5~:gold:], choose and take one Artifact from the opponent's Discard Pile.
  - A Hero carrying the Grail Token is not protected by the _Sanctuary_ effect.
  - If a Hero carrying the Grail Token surrenders or is defeated by an enemy Hero, they give the Token to the opponent.
  #next-column()

  - If a Hero carrying the Grail Token is defeated by a Neutral Army, the Grail Token is placed on the Field where the Hero was defeated. Any Hero visiting this Field takes the Token and loses all remaining~:movement:.

  == Victory Conditions

  - At the end of any Round, your Hero possesses the Grail Token and your team can afford all remaining *tranches*.
  - In *PvP games*, if nobody wins after 13 Rounds, the winner is the player/team who is able to pay the highest *tranche* value with their remaining resources.

  // Below both columns of this page.
  #on-page(y: 20.06cm, block(width: text-width)[
    #game-table(
      height: 11.72cm,
      columns: (25%, 71%),
      header: ([Tile and Location], [Additional Rules]),
      heights: (1cm, 1cm, 2cm, 1.3cm, 2cm, 1.3cm),
      [Obelisk], [Choose one Minor Artifact from Resource Cards, or take 6~:gold:],
      [N1 Witch Hut], [Instead of standard effect, you may take _Estates_ Ability.],
      [\#C1 Warrior Tomb],
        [Instead of *one* Artifact Search, you may choose Minor or Major Artifact from Resource Cards. The other Search must be from Artifact Deck.],
      [\#C1/C2 Shrine of Magic Incantation],
        [Instead of searching for a Spell, you may take one _View Air_ Spell.],
      [\#C1 Settlement],
        [Combat with Neutral Units cannot be skipped#text(amber, super[\*]). The chosen settlement bonus is doubled#text(amber, super[\*\*]). Choose 5 (if you're first to Flag) or 2 (otherwise) artifacts from Resource Cards.],
      [C2 Grail],
        [Combat with Neutral Units cannot be skipped#text(amber, super[\*]). Take the Grail Token and lose all remaining :movement-yellow:.],
    )

    #v(-19pt)
    #set text(size: 9.96pt, top-edge: 8.4pt, bottom-edge: -3.6pt)
    #set par(spacing: 0pt, leading: 0pt)

    #h(3pt)#super[\*] Including Quick Combat. Bypassing without visiting the Field (such as with the _Pathfinding_ Ability) is still allowed.

    #super[\*\*] For example: if you choose increasing :valuables: production, you increase it by two and get 2~:valuables: if you are first player to Flag this settlement. If you choose reinforcement, you may reinforce two Units.
  ])

  #next-column()

  == Defeat Conditions

  - Fail to pay a required *tranche*.
  - In *Solo play*: fail to meet the Victory Condition by the end of Round 13.
  - In *PvP games*, if both players/teams cannot pay their *tranche* in the same Round, the player/team with the highest *tranche* value in remaining resources wins, with the Grail Token counting as 60~:gold:.

  == Timed Events

  Players must pay tranches at the start of specific Rounds#footnote[The tranches are paid *after* other Round-beginning effects, including receiving resources or Astrologers Card], as shown in the table below. After paying, *remove all Black Cubes* from every Windmill and Water Wheel on the map.

  #game-table(
    title: [Tranches depending on the variant],
    narrow: true,
    height: 7.13cm,
    columns: (1fr, 1fr, 1fr, 1fr),
    header: ([Round], [Solo], [1v1], [2v2]),
    heights: 0.9cm,
    [4th], [20~:gold:], [15~:gold:], [30~:gold:],
    [8th], [50~:gold:], [35~:gold:], [70~:gold:],
    [12th], [80~:gold:], [–], [–],
    [13th], [–], [60~:gold:], [120~:gold:],
  )

  #place(dy: 39pt, picture("art/elemental_conflux.png", width: 100%, opacity: 20%))

  #map("gold_rush-solo.png", width: 5.1cm, at: (15.25cm, 5.14cm))[
    #label(69.61%, 73.38%, color: sky-blue)[N1]
    #label(74.9%, 42.19%, color: sky-blue)[\#C1]
    #label(80.59%, 9.05%, color: sky-blue)[C2]
    #caption-at(50%, 110.42%)[SOLO VARIANT]
  ]

  #v(1fr)

  #map("gold_rush-1v1.png", width: 7.82cm, at: (15.25cm, 12.58cm))[
    #label(46.81%, 73.26%, color: sky-blue)[N1]
    #label(50%, 42.36%, color: sky-blue)[\#C1]
    #label(54.48%, 8.98%, color: sky-blue)[C2]
    #caption-at(50%, 112.93%)[1v1 VARIANT]
  ]

  #v(1fr)

  #map("gold_rush-2v2.png", width: 8.5cm, at: (15.39cm, 21.36cm))[
    #label(50.35%, 44%, color: sky-blue)[N1]
    #caption-at(50%, 108.57%)[2v2 VARIANT]
  ]
]
