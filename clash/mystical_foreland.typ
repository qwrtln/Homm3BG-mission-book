#import "/lib/book.typ": *

#scenario(
  type: [Clash/Alliance Scenario],
  title: [Mystical Foreland],
  image: "images/skills/pathfinding.png",
) <mystical-foreland>

#show: closer.with(per-language(100%, "text spacing"))

// This page has one line more than others.
#pad(bottom: -14.5pt, columns(2)[
  *Author:* BoberL

  _Colonization of the unseen lands went well, until your scouts brought news of unknown horse trails by the nearby lake.
  You are not the only one looking for the Mystical Foreland.
  Double the nightguard and move out at dawn._

  == Scenario Length

  16 Rounds

  == Player Setup

  *Player Count:* 4

  *Starting Resources:* 14~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 15~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - Search~(2) the :bronze: Neutral Deck
  - A "Few" chosen :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 4 × Starting (I) Map Tiles
  - 8 × Far (II--III) Map Tiles
  - 14 × Near (IV--V) Map Tiles (6 Land, 6 Sea, 2 Subterranean). These Tiles should not contain any Obelisks.
  - 3 × Center (VI--VII) Map Tiles (1 Grail, 1 Sea, 1 Subterranean)

  Green-tinted Tiles in the Scenario map layout contain *Creature Banks*.

  #per-language(none, "break before 'Victory Conditions'")

  == Victory Conditions

  - Obtain the Grail Token and bring it to your Faction Town, OR
  - Eliminate all opponents.

  == Defeat Conditions

  If no player brings the Grail Token to their Town, all players lose the Scenario.

  == Timed Events

  *4th Round:*
  - Each player may immediately :reinforce: one :bronze: Unit of their choice for free, or one :silver: Unit of their choice at a cost reduced by 4~:gold:.

  *6th Round:*
  - Remove all Black Cubes from the map except those on Learning Stones.

  *8th Round:*
  - Increase your :gold:, :building_materials: or :valuables: income once.

  *9th Round:*
  - Draw and resolve an additional Event Card.
    Drawer rotates clockwise after each.

  *10th Round:*
  - Repeat the Timed Events of Round 6.
  - From now on, the *Custom Combat Rule* applies (see Additional Rules below).

  *12th Round:*
  - Each player may :pay: 5~:gold: to Search~(2) the :artifact:, :skill:, or :spellpower: Deck.
    A player may do this up to 3 times, paying 5~:gold: each time.

  *14th Round:*
  - Repeat the Timed Events of Round 6.
])

#pagebreak()

#columns(2, fill-page: false)[
  == Additional Rules

  === Setup Changes

  - Before the game, remove the *Diplomacy* and *Pathfinding* Abilities, the *Den of Thieves*, *Mercenary Camp*, and *Prison* Events, and the *Ambassador's Sash* and *Diplomat's Ring* Artifacts.
  - Before the game, split the :artifact: Deck by rarity into 3 separate Decks: *Relic*, *Major*, and *Minor*.
  - Level VII Neutral Combats cannot be skipped.
  - If you defeat an enemy Hero, gain 1~:experience: and Search~(2) the Ability or :artifact: Deck.
  - Depending on the difficulty, players can choose their starting bonus:
    - *Easy*: Roll 2~:resource: or 2~:treasure: and gain both bonuses *OR* Search~(4) any :artifact: Deck.
    - *Normal*: Roll 2~:resource: or 2~:treasure: and gain one chosen bonus *OR* Search~(3) the *Major* or *Minor* :artifact: Deck.
    - *Hard*: Roll 2~:resource: and gain one chosen bonus *OR* Search~(2) the *Major* or *Minor* :artifact: Deck.
    - *Impossible*: Roll 1~:resource: and gain its bonus *OR* Search~(2) the *Minor* :artifact: Deck.

  === Gameplay Rule Adjustments

  - When you Search the :artifact: Deck, roll 2 Attack Dice to determine which :artifact: Deck to draw from.
    The result depends on the Tile your Hero stands on, as shown in the table below.
  - If playing Alliance mode, the team that's being attacked may :pay: 10~:gold: to move either Player to the defending town and allow them to use their Deck.

  === Map Constraints

  - A Hero may not cross a *Red Border*, drawn as a red line between two Tiles in the Scenario map layout, by any means.
  - The Grail Tile and the two Sea Tiles adjacent to it are also Subterranean, as marked in the Scenario map layout.
  - Entering or leaving a Sea Tile costs only an extra 1~:movement:.
  - If playing Alliance mode, alternate starting Tile placement such that allies do not start adjacent to each other.

  === Grail Rules

  - To conquer the Grail (VII), players fight the *Grail Army* instead of the regular Neutral army.
    It contains the regular Neutral Units plus an extra 1~:azure: Unit and 1~:golden: Unit.
    Enemy Units get a permanent *Stack Token* according to the difficulty:
    - *Easy*: 1~*Stack Token* placed on any :golden: Unit.
    - *Normal*: 1~*Stack Token* placed on any :azure: Unit.
    - *Hard*: 2~*Stack Tokens* placed on 1~:golden: Unit and 1~:azure: Unit.
    - *Impossible*: 2~*Stack Tokens* placed on any :azure: Units.
  - A player who is defeated in Combat or surrenders drops the Grail Token on the Field where the Hero was defeated or surrendered.
  - A player holding the Grail gains extra 1~:movement: every Turn.
  - A player holding the Grail Token has their :hand: Limit increased by 2.
  - If a Hero holding the Grail Token uses Angel Wings to fly over Blocked Fields, Dimension Door, Fly or Town Portal, the Grail Token is placed on the Field the Hero occupied before the move.

  === Neutral Unit Recruitment

  - Once during your Turn, you may :pay: one of the following costs to Search~(2) the Neutral Units Deck.
    Each option requires the Town Buildings listed before it.
    You cannot use Empowered Scouting for this Search.
    - :bronze: *Dwelling*: 3~:gold:, 1~:building_materials: for :bronze:
    - :silver: *Dwelling*: 4~:gold:, 2~:building_materials: for :silver:
    - :golden: *Dwelling*: 6~:gold:, 3~:building_materials:, 1~:valuables: for :golden:
    - :golden: *Dwelling*, *Citadel*: 8~:gold:, 4~:building_materials:, 2~:valuables: for :azure:

    You may then choose one of the Units and :pay: its full cost to recruit it.

  === Field Rewards

  - *Temple of the Sea*: 15~:gold:.
    Search~(3) the :artifact: Deck *twice*.
    You may remove 2 Statistic Cards from your Deck or Discard Pile and take their Empowered counterparts into your hand in their stead.

  #next-column()

  - *Random Town:* You may :recruit: and :reinforce: one of the Units from the defending Town for half its cost, excluding :valuables: (rounded down). _Example: After defeating a Castle Army, you may now :recruit: and :reinforce: Archangels for 25~:gold: and 3~:valuables:._
  - *Cyclops Stockpile*: 10~:building_materials:, 5~:valuables:. Your Units gain a permanent +1~:attack: and +1~:initiative:, including Units you Recruit later.
  - Stepping on a Sanctuary Field lets you Search~(2) your Deck.

  === Custom Combat Rule

  Starting in the 10th Round, the following rules apply:
  - Place one extra *Stack Token* on each enemy Neutral :golden: Unit. Do not place it in Combat against the *Grail Army* or another player.
  - For each extra *Stack Token*, the Hero gains additional +1~:movement:.
  - For every :golden: Unit you defeat in a Neutral Combat, gain 5~:gold: and either 2~:building_materials: or 1~:valuables:.
]

#v(1fr)

// Results of the two Attack Dice, one pair per line, the numbers below each other.
#let rolls(..pairs) = grid(
  columns: 2, column-gutter: if pairs.pos().len() == 1 { 5pt } else { 8.5pt }, align: (right, left),
  ..pairs.pos().map(pair => {
    let (first, second) = pair.split(" ")
    (strong(first + ","), strong(if second == "0" { hide("+") } + second))
  }).flatten()
)

#game-table(
  title: [Artifact Rolls],
  title-gap: 11.1pt,
  height: 9.68cm,
  columns: (18%, 1fr, 1fr, 1fr),
  header: ([Type], [Starting (I) \ Far (II--III)], [Near (IV--V)], [Center (VI--VII)]),
  header-height: 1.25cm,
  heights: 1.8cm,
  [Relic], rolls("+1 +1"), rolls("+1 +1", "0 +1"), rolls("+1 +1", "0 +1", "0 0"),
  [Major], rolls("0 +1", "0 0"), rolls("0 0", "–1 +1"), rolls("0 –1", "–1 +1"),
  [Minor], rolls("–1 –1", "–1 0", "–1 +1"), rolls("–1 –1", "–1 0"), rolls("–1 –1"),
)

#v(4.4pt)

#pagebreak()

#backdrop("art/implosion.png", x: 10.5cm, y: 14.85cm, width: 23.1cm, opacity: 10%)

#map("mystical_foreland.png", width: 15.29cm, at: (10.5cm, 14.85cm))[
  #pointer((91.9%, 17.3%), ((89.5%, 23.1%), (88.7%, 27.7%), (83.1%, 30.1%)))
  #pointer((91.9%, 17.3%), (91.9%, 34.6%))
  #pointer((91.9%, 17.3%), ((98.5%, 27.6%), (108.4%, 36.2%), (101.7%, 46.5%)), ((99.0%, 50.6%), (94.5%, 51.2%), (90.0%, 51.2%)))
  #tag(92.13%, 38.32%)[Grail]
  #label(91.87%, 12.72%, leading: 0.32em)[Subterranean \ Tiles]
  #caption-at(50%, 106.59%, size: 11.96pt)[SCENARIO MAP LAYOUT]
]
