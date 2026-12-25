#import "/lib/book.typ": *
#import "/lib/random-scenario.typ": last-steps, steps-by-player, tile

#chapter(title: [Random Scenario], image: "images/random.png", capitals: true) <random-scenario>

#columns(2, fill-page: false)[
  _As dice roll and fortunes shift, the lands of Antagarich spread before you in all their splendor.
  Your destiny follows these celestial rolls, each battle and treasure determined by chance.
  Will you emerge victorious in this battle royale, claim the sacred grail, or stand alone as the king of the hill when the final die settles?_ // no-check-caps

  Instead of playing a specific Scenario, you can follow these guidelines to create a random one.
  Of course, you can adjust everything at will.

  == Scenario Type

  Choose one of the following types for your play:

  *Free-for-All* -- Win by eliminating your opponents or gaining more Victory Points (VPs) than them.
  VPs are counted in accordance to the Tournament book.
  Additionally, you get:
  - 5 VPs for flagging a Dragon Utopia for the first time.
  - 2 VPs for controlling the Dragon Utopia at the end of the game.
  - 5 VPs for bringing the Grail to your Faction Town _OR_ 3 VPs for owning the Grail at the end of the game.

  *King of the Hill* -- Start a map with a Dragon Utopia in the middle.
  You don't need to fight the Level 7 Combat to capture it.
  You get 1 VP for each Round you hold the Dragon Utopia under your control, no VPs from anything else.

  *Capture the Grail* -- Start a map with the Grail in the middle.
  Standard Grail rules apply: spend 2~:movement: to dig it up, and bring it to your Town.

  #next-column()

  == Map Size

  *Small (S) Map:* 8 Rounds, and give every player:
  - 1 × Starting (I) Map Tile
  - 2 × Far (II--III) Map Tiles

  *Medium (M) Map:* 12 Rounds, and give every player:
  - 1 × Starting (I) Map Tile
  - 2 × Far (II--III) Map Tiles
  - 1 × Near (IV--V) Map Tile

  *Large (XL) Map:* 16 Rounds, and give every player:
  - 1 × Starting (I) Map Tile
  - 2 × Far (II--III) Map Tiles
  - 2 × Near (IV--V) Map Tiles

  #game-table(
    title: [Central Map Tile(s)],
    narrow: true,
    height: per-language(9.68cm, "height of the center table"),
    width: 99%,
    columns: (1.7em, 1fr, 1fr, 1fr),
    header: ([], [Free-for-All], [King of the Hill], [Capture the Grail]),
    header-height: 1.4cm,
    heights: (1.8cm, 2.2cm, 1.8cm),
    [S], tile("near-tile.png"), tile("center-tile.png") + [with a Dragon Utopia #box[(C1 or C3)]], tile("center-tile.png") + [with a \ Grail \ #box[(C2 or C4)]],
    [M], tile("medium.png", width: 56pt), above, above,
    [XL], tile("center-tile.png"), above, above,
  )
]

#pagebreak()

== Map Setup

First, place the Central Map Tile(s) for your Scenario type and size in the middle.
Decide player order before placing the remaining Tiles.
In reverse player order, each player places one Tile in descending level (Near → Far → Starting). // no-check-caps
Every new Tile needs to connect to at least one existing Tile.

The following *example* shows building the map for a *3-player XL Free-for-All*, with player 1 playing as #text(rampart-green)[*Rampart*], player 2 as #text(inferno-red)[*Inferno*], and player 3 as #text(castle-blue)[*Castle*].
First, put the Center (VI--VII) Map Tile in the middle, and then proceed to distribute Near (IV--V) Map Tiles in the following order:

#steps-by-player(
  castle: [Player 3: Castle],
  inferno: [Player 2: Inferno],
  rampart: [Player 1: Rampart],
)

Then, keeping the same order, place Far (II--III) Map Tiles, and finally Starting (I) Map Tiles:

#last-steps

#pagebreak()

== Player Setup

Choose your *starting conditions* and *Town strength*.

#v(4pt)

#table-frame(
  height: 13.76cm,
  table-rows(
    title: [Starting Conditions],
    width: 99%,
    columns: (per-language(12%, "width of the first column of the starting table"), 1fr, 1fr, 1fr),
    header: ([], [Stingy], [Fair], [Generous]),
    heights: per-language((1.8cm, 1.4cm), "row heights of the starting table"),
    align-cells: left,
    [Army],
      [2 × "Few" cheapest :bronze: Units],
      ["Pack" of cheap :bronze: Units \ "Few" chosen :bronze: Units],
      ["Pack" of chosen :bronze: Units \ "Few" cheap :silver: Units],
    [Starting Resources],
      [10~:gold:, 3~:building_materials:, 1~:valuables:],
      [16~:gold:, 5~:building_materials:, 1~:valuables:],
      [20~:gold:, 8~:building_materials:, 2~:valuables:],
  ),
  table-rows(
    title: [Town Strength],
    width: 99%,
    columns: (12%, 1fr, 1fr, 1fr),
    header: ([], [Settlement], [City], [Capitol]),
    heights: (1.4cm, 2.0cm),
    align-cells: left,
    [Starting Income],
      [10~:gold:, 0~:building_materials:, 0~:valuables:],
      [15~:gold:, 0~:building_materials:, 1~:valuables:],
      [20~:gold:, 2~:building_materials:, 1~:valuables:],
    [Town Buildings],
      [:bronze: Dwelling],
      [:bronze: Dwelling \ City Hall],
      [:bronze: Dwelling \ City Hall \ Citadel],
  ),
)

#v(11pt)

#columns(2, fill-page: false)[
  == Timed Events

  *1st Round:*
  - All Heroes gain +1~:movement:.

  *6th and 9th Rounds:*
  - Remove all Black Cubes from every Water Wheel and Windmill on the map.

  *10th Round:*
  - Player(s) whose Main Hero has the least experience roll 2~:resource:.

  *12th Round:*
  - Repeat event of Round 6.

  #next-column(spread: true)

  == Additional Rules

  - When Visiting a an Obelisk, roll 2~:treasure: and choose 1 to resolve.
  - Players can spend their Build Token at any time to perform Trading Post actions.
  - Level VII Combat cannot be skipped by Diplomacy or any other means.
]
