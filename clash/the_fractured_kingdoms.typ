#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [The Fractured Kingdoms],
  image: "images/two_way_monolith.png",
  lines: per-language(1, de: 2),
) <the-fractured-kingdoms>

#show: closer.with(pl: 90%, cs: 90%)

#columns(2, fill-page: false)[
  *Author:* mopo

  _A terrible Armageddon has struck the lands. Five rulers have found their kingdoms broken and torn apart, but after some time has passed, they discovered their lands had drifted in the magic-laden space of this universe to collide with one another. All five recognize that their first priority must be to rebuild and regrow, and they form a five-kingdom alliance. However, each also knows in the back of their minds that whoever breaks the alliance first, would gain a sharp first-strike advantage..._

  == Scenario Length

  This Scenario is played over 16 Rounds.

  == Player Setup

  *Player Count:* 5 free-for-all

  *Starting Resources:* 10~:gold:, 6~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - 3 × A "Few" :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 5 × Starting (I) Map Tile; *rotate them* so that their *blocked Fields* match the ones marked in the Scenario map layout
  - 10 × Near (IV--V) Map Tile
  - 10 × Far (II--III) Map Tile
  - 5 × Center (VI--VII) Map Tile

  == Victory Conditions

  Score the most Victory Points (VPs) by the end of the 16th Round.

  == Timed Events

  *4th Round:*
  - All yellow borders on the Starting (I) Map Tiles are ignored until the end of the game.

  *6th, 9th and 12th Rounds:*
  - Remove all Black Cubes from every Water Wheel and Windmill.

  == Additional Rules

  Before this Scenario:
  - Split the Artifact Deck by rarity into 3 separate Decks (Minor, Major, and Relic).
    A player may gain only Minor Artifacts on Starting or Far Tiles, Minor or Major Artifacts on Near Tiles, and Major or Relic Artifacts on Center Tiles.
  - Split the Spell Deck into 2 separate Decks (Basic and Expert Spells). Magic Arrow is a Basic Spell.
    A player may gain only Basic Spells on Starting or Far Tiles, Expert Spells on Near or Center Tiles.

  During this Scenario:
  - Each :movement_token_green: in the map layout is a one-way monolith.
    Any Hero on the Field an :movement_token_green: points away from can pay 1~:movement: to go to the Field that :movement_token_green: is pointing to.
  - You can defend your Town with your Hero if you have your Main Hero on your Starting (I) Map Tile.

  #next-column(spread: true)

  Victory Points are counted in accordance to the Tournament book. Additionally, you get:
  - 2 VP for flagging a Dragon Utopia for the first time
  - 2 VP for having the Dragon Utopia flagged at the end of the game
  - 5 VP for bringing the Grail to your Faction Town OR 3 VP for being in possession of the Grail at the end of the game

  #per-language(next-column(spread: true), de: none)

  == Optional Rules

  - All :movement_token_green: indicate two-way monoliths instead of one-way.
    Heroes can travel in either direction by paying 1~:movement:.
  - The monoliths start inactive (place them the inactive :movement_token_red: side up).
    Heroes must pay 1~:building_materials: and 1~:movement: to activate them.
  - Heroes can destroy monoliths by paying 1~:movement:.
    Flip a destroyed monolith to the :movement_token_red: side up.
]

#backdrop("art/two_way_monolith.png", x: 11.34cm, y: 18.86cm, width: 25.2cm, opacity: 7%)

#map("the_fractured_kingdoms.png", width: 18.9cm, at: (10.5cm, per-language(18.01cm, pl: 18.14cm, cs: 18.56cm, de: 23.94cm, ru: 17.49cm)))[
  #label(15.8%, 4%, color: green, size: 9.96pt, box(width: per-language(4cm, pl: 4.2cm), align(left)[Green borders mean adjacent Tiles.]))
  #pointer(color: green, width: 1.5pt, (19.3%, 5.3%), (39.4%, 44.6%))
  #pointer(color: green, width: 1.5pt, (19.3%, 5.3%), (50.0%, 36.5%))

  #green-border(62.7%, 45.7%, -13deg)
  #green-border(39.4%, 45.4%, -162deg)
  #green-border(51.3%, 36.5%, -90deg)
  #green-border(43.7%, 59.4%, 127deg)
  #green-border(57.9%, 59.4%, 65deg)

  #monolith-arrow(67.7%, 69.9%, 142deg)
  #monolith-arrow(78.6%, 80.2%, -38deg)
  #monolith-arrow(76.0%, 39.0%, 72deg)
  #monolith-arrow(88.1%, 31.4%, -108deg)
  #monolith-arrow(45.8%, 8.8%, 176deg)
  #monolith-arrow(48.7%, 22.5%, -4deg)
  #monolith-arrow(10.3%, 41.1%, 99deg)
  #monolith-arrow(24.6%, 43.3%, -81deg)
  #monolith-arrow(37.6%, 72.1%, -155deg)
  #monolith-arrow(31.2%, 86.1%, 25deg)

  #blocked-field(39.7%, 33.0%, 25.5deg)
  #blocked-field(62.7%, 33.1%, -23deg)
  #blocked-field(69.5%, 56.0%, -67.7deg)
  #blocked-field(50.7%, 69.3%, 0deg)
  #blocked-field(31.9%, 55.4%, 71deg)
]
