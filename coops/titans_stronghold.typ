#import "/lib/book.typ": *

#scenario(
  type: [Cooperative Scenario],
  title: [Titans' Stronghold],
  image: "images/spells/earthquake.png",
) <titans-stronghold>

#show: closer.with(per-language(100%, "text spacing"))

#columns(2)[
  *Author:* Invoceusse

  *Source:* #link("https://discord.com/channels/740870068178649108/1219333721019256943")[Archon Studio Discord]

  _A long time ago, a mighty fortress was built to house the fantastic and murderous Titans.
  No one has ever entered and returned to tell the tale.
  Now, there are rumors about the death of the guardians and an incredible amount of treasures, potentially including the best bow in the world. \
  If this legend of the empty fort is true, it's time for excavation. \
  But for now, you and your allies need to find the keys spread across Antagarich to open the gate of the Titans' Stronghold._

  == Scenario Length

  16 Rounds (15 on Impossible difficulty)

  == Player Setup

  *Player Count:* 1--6

  *Starting Resources:* 30~:gold:, 8~:building_materials:, 2~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Pack" of chosen :bronze: Units
  - A "Few" chosen :bronze: Units

  *Town Buildings:* None

  *Map Tile Pool:* None

  *Additional Bonus:* None

  #next-column()

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tiles
  - 2P × Far (II--III) Map Tiles
  - 2P × Near (IV--V) Map Tiles
  - (P + 1) × Center (VI--VII) Map Tiles

  *NOTE:* If you don’t have enough VI--VII Tiles, you can
  use another Tile near I Tiles. The center of this
  Tile is the Titans’ Stronghold.

  == Victory Conditions

  Kill all Units in the Titans' Stronghold (the center of Tile VI--VII next to Tiles I).

  == Defeat Conditions

  There are undefeated Units left in the Titans' Stronghold at the end of Round 16 (15 on Impossible difficulty).

  #backdrop("art/shackles_of_war.png", x: per-language(11cm, "x of the picture shackles_of_war"), y: per-language(25.56cm, "y of the picture shackles_of_war"), width: per-language(6.38cm, "width of the picture shackles_of_war"), opacity: 20%, mirrored: per-language(false, "whether the picture shackles_of_war is mirrored"))

  #v(18pt)

  == Timed Events

  *4th, 8th and 12th Rounds:*
  - Remove all Black Cubes from every Water Wheel, Windmill, and Mystical Garden on the map.

  #next-column()

  == Additional Rules

  - Remember: the center of VI--VII Tile next to all I Tiles is the Titans' Stronghold.
  - No one can enter the Titans' Stronghold until all other VII Fields are flagged by any player.
  - After defeating a Level VII Neutral army, instead of resolving the Field, the player chooses an option three times from the following list (an option may be chosen multiple times):
    - Another player (your choice) gains 5~:gold:
    - Another player (your choice) gains 2~:building_materials:
    - Another player (your choice) gains 1~:valuables:

    Then, flag the VII Field with a Faction Cube.
    (There is no bonus in solo play!)
  - Ignore all yellow borders on Starting Tiles I.
  - You can use your build Token to give your resources to another player.
  - Two players can use their build Tokens to exchange Artifacts and/or Spells.
  - Whenever a player Visits an Obelisk, that player rolls one treasure Die and one resource Die, and resolves one of them.
  - When all VII Fields (excluding the Titans' Stronghold) are flagged, randomly draw and shuffle the specified number (see the next page) of Neutral Unit Cards from each of their corresponding Decks to create a separate Deck of Neutral Units for the Titans' Stronghold (the Deck of the Titans' Stronghold is sometimes split in two because certain Scenarios are otherwise impossible to implement with the Cards from certain expansions).
  - Any time a Hero enters the Titans' Stronghold, they draw 5 Cards from the Titans' Stronghold Deck instead of from the Neutral Unit Card Decks. The Units are placed on the Combat Board (see page 29, "Neutral Unit Setup" in the Core Rulebook). Players attempt to defeat the Units they find in the Titans' Stronghold. Any Neutral Units defeated during Combat in the Titans' Stronghold are returned to their respective Neutral Unit Decks instead of the Titans' Stronghold Deck. Any Neutral Units surviving Combat in the Titans' Stronghold are shuffled back into the Titans' Stronghold Deck. If there are not enough Unit Cards in this Deck, draw as many Unit Cards as are available and place them on the Combat Board.
  - Combat in the Titans' Stronghold now costs 1~:movement: to extend per Combat Round, just like Combat against non-Azure tier Units.
  - Additionally, no player can:
    - Attack other Heroes.
    - Capture a Mine or Settlement that is already controlled.

  #v(1fr)

  #align(center, picture("art/dimension_door.png", width: per-language(100%, "width of the picture dimension_door"), opacity: 20%))

  #v(1fr)
]

#pagebreak()

#game-table(
  title: [Strength of Titans' Stronghold Armies],
  height: 14.27cm,
  width: 98%,
  columns: (12%, 1fr, 1fr, 1fr, 1fr),
  header: ([], [Easy], [Normal], [Hard], [Impossible]),
  heights: (1.2cm, 1.2cm, 1.8cm, 1.8cm, 1.8cm, 1.8cm),
  [1 player],
    [3:bronze: 2:silver: 1:golden: 1:azure:],
    [2:bronze: 2:silver: 2:golden: 1:azure:],
    [2:bronze: 2:silver: 2:golden: 2:azure:],
    [1:bronze: 2:silver: 2:golden: 3:azure:],
  [2 players],
    [5:bronze: 5:silver: 3:golden: 1:azure:],
    [4:bronze: 5:silver: 3:golden: 2:azure:],
    [2:bronze: 5:silver: 5:golden: 3:azure:],
    [1:bronze: 5:silver: 7:golden: 4:azure:],
  [3 players],
    [8:bronze: 7:silver: 4:golden: 2:azure:],
    [6:bronze: 7:silver: 5:golden: 3:azure:],
    [2:bronze: 3:silver: 4:golden: 3:azure: \ Then \ 2:bronze: 4:silver: 3:golden: 2:azure:],
    [1:bronze: 3:silver: 5:golden: 3:azure: \ Then \ 1:bronze: 4:silver: 5:golden: 3:azure:],
  [4 players],
    [10:bronze: 10:silver: \ 6:golden: 2:azure:],
    [8:bronze: 10:silver: 6:golden: 4:azure:],
    [2:bronze: 5:silver: 5:golden: 3:azure: \ Then \ 2:bronze: 5:silver: 5:golden: 3:azure:],
    [1:bronze: 5:silver: 7:golden: 4:azure: \ Then \ 1:bronze: 5:silver: 7:golden: 4:azure:],
  [5 players],
    [6:bronze: 6:silver: 4:golden: 1:azure: \ Then \ 7:bronze: 6:silver: 3:golden: 2:azure:],
    [5:bronze: 6:silver: 4:golden: 2:azure: \ Then \ 5:bronze: 6:silver: 4:golden: 3:azure:],
    [3:bronze: 6:silver: 6:golden: 4:azure: \ Then \ 3:bronze: 6:silver: 6:golden: 4:azure:],
    [1:bronze: 6:silver: 8:golden: 6:azure: \ Then \ 2:bronze: 6:silver: 8:golden: 5:azure:],
  [6 players],
    [8:bronze: 8:silver: 4:golden: 1:azure: \ Then \ 7:bronze: 7:silver: 5:golden: 2:azure:],
    [6:bronze: 8:silver: 4:golden: 3:azure: \ Then \ 6:bronze: 7:silver: 5:golden: 3:azure:],
    [3:bronze: 8:silver: 7:golden: 5:azure: \ Then \ 3:bronze: 7:silver: 8:golden: 4:azure:],
    [3:bronze: 7:silver: 11:golden: 6:azure: \ Then \ 3:bronze: 8:silver: 10:golden: 6:azure:],
)

#v(1fr)

#align(center, picture("art/land_mine.png", width: 55%, opacity: 20%))

#pagebreak()

#backdrop("art/hellstorm_helmet.png", x: 10.5cm, y: 14.85cm, width: 21cm, opacity: 7%)

#v(-3em)

#map("titans-1.png", width: 3.78cm, at: (5.7cm, 5.17cm), caption: [1-PLAYER SCENARIO])
#map("titans-2.png", width: 6.3cm, at: (14.7cm, 5.17cm), caption: [2-PLAYER SCENARIO])
#map("titans-3.png", width: 7.98cm, at: (5.7cm, 12.52cm), caption: [3-PLAYER SCENARIO])
#map("titans-4.png", width: 7.98cm, at: (14.7cm, 12.52cm), caption: [4-PLAYER SCENARIO])
#map("titans-5.png", width: 9.24cm, at: (6.12cm, 21.14cm), caption: [5-PLAYER SCENARIO], caption-x: 45.5%)
#map("titans-6.png", width: 9.24cm, at: (14.66cm, 21.35cm), caption: [6-PLAYER SCENARIO], caption-x: 45.0%)
