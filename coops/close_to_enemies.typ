#import "/lib/book.typ": *
#scenario(
  type: [Cooperative Scenario],
  title: [Close to Enemies],
  image: "images/skills/ballistics.png",
) <close-to-enemies>

#columns(2, fill-page: false)[
  *Author:* Kelghor

  _"Sir! The raiders are at our gates!"_

  _"Sound the warhorn! We'll drive them back as always!" you command, and go to defend the city. Just as you have done many times before. Such is the harsh life of the border clans, where wars and skirmishes with neighboring rivals never truly end. Fortunately, your alliance remains strong, and you know your back is covered._

  _The time has come to end these long-standing wars and crush your enemies like a bug once and for all!_

  == Scenario Length

  7 Rounds

  == Player Setup

  *Player Count:* 1--6

  *Starting Resources:* 14~:gold:, 5~:building_materials:, 2~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Few" chosen :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tiles
  - 4P × Far (II--III) Map Tiles of the same terrain as player's Town, one of which must contain a Settlement

  Place Far (II--III) Map Tiles with Settlements matching your Faction's terrain in positions marked by colored Cubes in the Scenario map layout.
  Each pair of same-colored Cubes indicates a Starting (I) Map Tile and its corresponding Far (II--III) Map Tile with a Settlement.

  *Map Tile Pool (choose one):*
  - *Personal Pool:* Each player takes remaining 1~×~Far (II--III) Map Tile without a Settlement that matches their Town's terrain
  - *Shared Pool:*
    - Remove all Far (II--III) Map Tiles without Settlements from the Map
    - Take collected Map Tiles from the Map and remaining prepared Tiles and shuffle them together
    - Return the shuffled Map Tiles to the Map in random order
    - Remaining Map Tiles form the Shared Pool

  == Victory Conditions

  - Conquer all Settlements.

  == Defeat Conditions

  - Any player loses their Town.
  - At least one Settlement remains unclaimed by the end of the 7th Round. Time has run out!

  == Timed Events

  *1st Round:*
  - At the start of the Round, all players reveal their _Nemesis Map Tiles_ (Far (II--III) Map Tiles containing Settlements that match their Town's home terrain). These Tiles may be revealed without any cost.

  *2nd Round:*
  - The first wave of Enemy Clan armies attacks all Towns (see section below).
  - After defending their Town, each player may hire a Secondary Hero for 5~:gold: during this Round. This still requires spending a Population Token.

  *3rd Round:*
  - At the start of the Round, each player discovers one Far (II--III) Map Tile. This Tile may be revealed at no cost, whether drawn from the pool or taken from the Map.

  *4th Round:*
  - The second wave of Enemy Clan armies attacks all Towns (see section below).
  - After defending their Town, each player may either Search (3) the _Artifact Deck_ or gain 5~:gold:.

  *6th Round:*
  - The third wave of Enemy Clan armies attacks all Towns (see section below).
  - After defending their Town, each player may either Search (3) the _Artifact Deck_ or gain 5~:gold:.

  *7th Round:*
  - During this Round, players may discard and draw twice at the start of their turn, instead of the usual once.

  == Additional Rules

  - Players can spend their Build Token at any time to perform Trading Post actions.
  - You can use your Units to defend your Town (without paying 8~:gold:) even if your Hero is not present.
  - Each Settlement is defended by Settlement Defenders from local clans (see below).

  == Enemy clan waves

  - Unconquered enemy Settlements will send clan armies to attack your Town!
  - A battle occurs at the start of each player's turn, after they discard and draw Cards.
  - Before combat, you may perform Town Actions and play Might and Magic Cards. However, you cannot move your Hero.
  - Each player must defend their own Town.
  - If you have a Citadel, the _Arrow Tower_ attack is reduced. The attacks for first/second/third wave become 2/3/4~:attack:.
  - This combat does not cost :movement:.
  - Refer to the _Enemy Clan Armies_ table for siege army strength.
  - If your main Hero is in an allied Town (not Settlement) when a Clan attacks another allied Town without a main Hero present, you may help defend using your Might and Magic Cards. The allied Hero will use their Units, and you can help them by playing Cards from your hand during combat.
  - Gain one :experience: when successfully defending your Town, regardless of whether your main Hero participated.

  == Settlements Defenders

  - The strength of Settlement Defenders is determined by the _Enemy Clan Armies_ table (last row).

  - After drawing an enemy army, a Player may discard one enemy Unit Card and draw a new Unit of the same Tier.
  - The combat does not cost :movement:.
  - After winning a combat, gain 2~:experience:.
]

// The German text is longer and shares its last page with the maps, which are smaller for that.
#pagebreak()

#map("close_to_enemies_1p.png", width: 4.07cm, at: (8.08cm, 4.62cm), caption: [1-PLAYER SCENARIO])

#map("close_to_enemies_example_1p.png", width: 4.07cm, at: (12.92cm, 4.62cm), caption: [EXAMPLE])

#map("close_to_enemies_2p.png", width: 6.61cm, at: (7.12cm, 10.77cm), caption: [2-PLAYER SCENARIO])

#map("close_to_enemies_example_2p.png", width: 6.61cm, at: (13.93cm, 10.77cm), caption: [EXAMPLE])

#v(14.56cm)

#game-table(
  title: [Enemy Clan Armies],
  height: 9.17cm,
  columns: (20%, 1fr, 1fr, 1fr, 1fr),
  header: ([], [Easy], [Normal], [Hard], [Impossible]),
  heights: 1.2cm,
  [First wave], [:bronze:], [:bronze::bronze:], [:bronze::bronze::bronze:], [:bronze::bronze::silver:],
  [Second wave],
    [:bronze::bronze:],
    [:bronze::bronze::silver:],
    [:bronze::silver::silver:],
    [:silver::silver::silver:],
  [Third wave],
    [:bronze::silver::silver:],
    [:bronze::bronze::silver::silver:],
    [:bronze::bronze::silver::silver::silver:],
    [:bronze::bronze::silver::silver::golden:],
  [Settlement Defenders],
    [:bronze::silver::silver::golden::golden:],
    [:silver::golden::golden::golden::golden:],
    [:golden::golden::golden::golden::golden:],
    [:golden::golden::golden::golden::golden:],
)

#pagebreak()

#map("close_to_enemies_3p.png", width: 7.52cm, at: (6.39cm, 8.28cm), caption: [3-PLAYER SCENARIO])

#map("close_to_enemies_example_3p.png", width: 7.52cm, at: (14.56cm, 8.28cm), caption: [EXAMPLE])

#map("close_to_enemies_4p.png", width: 9.59cm, at: (6.38cm, 20.47cm), caption: [4-PLAYER SCENARIO], caption-y: 104.2% + 0.6em)

#map("close_to_enemies_example_4p.png", width: 9.28cm, at: (14.78cm, 20.81cm), caption: [EXAMPLE])

#pagebreak()

#backdrop("art/ballista.png", x: 10.5cm, y: 14.85cm, width: 23.1cm, opacity: 7%)

#map("close_to_enemies_5p.png", width: 8.54cm, at: (6.92cm, 8.23cm), caption: [5-PLAYER SCENARIO])

#map("close_to_enemies_example_5p.png", width: 8.49cm, at: (14.13cm, 8.22cm), caption: [EXAMPLE])

#map("close_to_enemies_6p.png", width: 7.65cm, at: (6.45cm, 19.09cm), caption: [6-PLAYER SCENARIO])

#map("close_to_enemies_example_6p.png", width: 7.62cm, at: (14.51cm, 19.05cm), caption: [EXAMPLE])
