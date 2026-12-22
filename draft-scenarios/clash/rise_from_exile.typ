#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Rise from Exile],
  image: "images/exile.png",
) <rise-from-exile>

#columns(2, fill-page: false)[
  *Author:* Laamakala

  _Cast out and crownless, Heroes wander the ruined frontier, seeking strength, allies, and the road back to their stolen throne._

  == Scenario Length

  This Scenario plays out over 12 Rounds.

  == Player Setup

  *Player Count:* 2 -- 6

  *Starting Resources:* 18~:gold:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - Search (3) Neutral :bronze: Units and place 2 chosen different Stack Tokens on them
  - Search (2) Neutral :silver: Units

  *Town Buildings:*
  - Mage Guild _or_ :building_special_tent: Building
  - City Hall

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - _P_ × Starting (I) Map Tiles
  - 3#emph[P] × Far (II--III) Map Tiles
  - _P_ × Near (IV--V) Map Tiles (with Obelisk)
  - 6 × Near (IV--V) Map Tiles (without Obelisk)
  - 1 × Center (VI--VII) Map Tile

  == Victory Points

  At the end of the Round 12, the player with the most Victory Points (VP) wins. In case of a tie draw Cards to your :hand: Limit and engage in a final Combat -- the winner is the victor. Players get VPs for:
  - 4 VPs for the first player to flag the Center VII Field.
  - 2 VPs for each enemy Main Hero defeated.
  - 1 VP for each flagged Obelisk.

  == Timed Events

  *1st and 2nd Round:*
  - All Secondary Heroes gain +1~:movement:.

  *3rd Round:*
  - Build either :building_special_tent: or :building_special_gears: Building in all uncaptured Starting Towns for free, ignoring any
    prerequisite buildings, and add a "Few" :bronze: Units to the guarding Units. Prerequisite buildings are not granted and must be built
    separately to use their effects.

  *4th Round:*
  - Build :bronze: Dwelling in all uncaptured Starting Towns for free and Reinforce the guarding :bronze: Units to "Pack".

  *5th Round:*
  - Build Citadel in all uncaptured Starting Towns for free and Reinforce the guarding :silver: Units to "Pack".

  *6th Round:*
  - Remove all Black Cubes from the map.

  #next-column(spread: true)

  == Additional Rules

  - All Heroes may move over blocked edges from their Starting Tile.
  - All players start with only their Secondary Hero on an empty Field on a Far Map Tile marked *"S"* that contains a Settlement.
  - Until their Starting Town has been captured, Secondary Heroes may gain rewards from each *Visitable* Field *twice*.
  - Once per Round, Secondary Heroes may discover a Map Tile for 0~:movement:.
  - Your M&M Deck acts as your Secondary Hero's Hand. Do not draw Cards at the beginning of your turn. After capturing your Starting Town, use the M&M Deck normally with your Main Hero.
  - After winning a Neutral Combat with your Secondary Hero, you may recruit one of the defeated Neutral Units by paying its recruitment cost.
  - Players may not use/build Buildings or recruit Units from their Starting Town until they have captured it.
  - Extending Starting Town Combat costs 0~:movement:.

  #next-column(spread: true)

  - *Starting Towns* are guarded by:
    - 2 × A "Pack" of the cheapest :bronze: Units
    - A "Few" of the most expensive :silver: Units
  - If a player loses Combat against their Starting Town, any defeated guards do not return.
  - After capturing the Starting Town:
    - Gain your Main Hero at a Level equal to the Round number and draw Cards to your :hand: Limit.
    - Gain 10~:gold:, 2~:building_materials:, and 1~:valuables:.
    - Gain 2 × A "Pack" of the cheapest :bronze: Units and place 1 Stack Token on the cheapest one.
    - Place 1 Stack Token on any :bronze: Unit.
  - *Obelisk:* Gain an Empowered Ability Token _or_ Search (5) :artifact:.
  - *Sanctuary:* Choose 1~:spellpower: from your Discard Pile. Remove it or return it to your hand.
  - After winning a Combat against another player's Main Hero, you may Search (3) :artifact:, then draw Cards up to your :hand: Limit.
]

#map("rise-from-exile.png", width: 9cm, at: (6.1cm, 21.79cm))[
  #label(16.67%, 22.96%, color: sky-blue)[S]
  #label(91.89%, 38.7%, color: sky-blue)[S]
  #label(8.56%, 69.58%, color: sky-blue)[S]
  #label(83.67%, 84.83%, color: sky-blue)[S]
  #caption-at(51.11%, 112.46%, size: 11.96pt)[2- or 4-PLAYER SCENARIO]
]

#map("rise-from-exile-6p.png", width: 8.1cm, at: (15cm, 21.99cm))[
  #label(16.67%, 25.67%, color: sky-blue)[S]
  #label(91.85%, 39.59%, color: sky-blue)[S]
  #label(41.85%, 95.99%, color: sky-blue)[S]
  #label(8.64%, 67.67%, color: sky-blue)[S]
  #label(58.27%, 11.39%, color: sky-blue)[S]
  #label(83.58%, 81.7%, color: sky-blue)[S]
  #caption-at(48.76%, 113.67%, size: 11.96pt)[3-, 5- or 6-PLAYER SCENARIO]
]

#pagebreak()

#columns(2, fill-page: false)[
  == Setup options

  You may use any Near and Center Tiles.

  Choose one Faction option. Then, you may add any Optional Rules:

  *Faction option: Chosen Factions*
  - Each player chooses their Faction and starting Hero. Their uncaptured Starting Town belongs to that Faction.
  - Instead of choosing starting :bronze: Units normally, each player may choose one of their Faction's two cheapest :bronze: Units.

  *Faction option: Unknown Factions*
  - Each player chooses any starting Hero from any Faction. Starting Towns remain random.
  - After capturing their Starting Town, each player chooses their Main Hero from that Town's Faction.
  - Add the Cards gained by your Secondary Hero to your Main Hero's Deck. You may add your starting Hero's Starting Ability Card, Specialty Card, or both to your Main Hero's Deck.

  *Optional Rule: Starting Unit Recruitment*
  - Add 15~:gold: to Starting Resources and recruit the starting Units by paying their Recruitment :gold: cost.

  *Optional Rule: Starting Stack Tokens cost*
  - :attack: -- 10~:gold:
  - :defense: -- 8~:gold:
  - :health_points: -- 5~:gold:
  - :initiative: -- 2~:gold:

  #next-column(spread: true)

  *Optional Rule: Unit Specialty Hero*
  - If a player's starting Hero has a Unit Specialty, that player may choose their starting :bronze: Unit to match that Specialty. _If that Unit is the most expensive :bronze: Unit of its Faction, their starting :silver: Unit must cost 10~:gold: or less._
  - After choosing your Main Hero, you may add your starting Hero's Starting Ability Card, Specialty Card, or both to your Main Hero's Deck.

  *Optional Rule: Main Hero Start*
  - Players start with their Main Hero instead of their Secondary Hero.
  - Until a player captures their Starting Town, their Deck acts as a depleting Hand. Discarded Cards are not shuffled back into the Deck.
  - When recruiting a Secondary Hero, choose one Hero from that Faction. You may add that Hero's Starting Ability Card, Specialty Card, or both to your Deck.
  - When Leveling Up, you may choose which of your Heroes' next Specialty Card to add to your Deck.
]

#map("rise-from-exile-short.png", width: 9cm, at: (15.5cm, 22.65cm))[
  #label(10.55%, 25.71%, color: sky-blue)[S]
  #label(90%, 31.54%, color: sky-blue)[S]
  #label(45.11%, 94.58%, color: sky-blue)[S]
  #caption-at(50%, 103.97%, size: 11.96pt)[10 ROUND SCENARIO]
]
