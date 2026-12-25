#import "/lib/book.typ": *

#scenario(
  type: [Rampart coop Campaign − Elixir of Life],
  title: [1\. Graduation Exercise],
  image: "images/heroes/gelu.png",
  campaign: [Elixir of Life],
) <rampart-graduation-exercise>

#columns(2)[
  *Author:* Tm335

  _Gelu is the youngest individual to ever graduate from the Forest Guard.
  He must pass one final test and then he will enter service under Lord Falorel: assemble the pieces to the Elixir of Life so the Deyjan lords can't destroy the precious combination artifact._

  _The Forest Guard is Erathia’s eyes and ears.
  We go where we are needed most and that is usually places difficult for traditional fighting forces to reach.
  We are shadows of the forest that see all and bring silent death with a single, unseen bowshot.
  You have done well in your training, Gelu, but now has come the time to take the final test.
  A small valley near Gaia's Crest will be the site of this trial.
  Clear the region of all the enemies to earn your place among the ranks of the Forest Guard.
  Good luck._

  == Scenario Length

  This Scenario plays out over 13 Rounds.

  == Player Setup

  *Player Count:* 2

  *Faction:* Rampart

  *Faction Hero:* Gelu (player 1), and Mephala or Clancy (player 2)

  *Starting Resources:* 15~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:* A "Few" Centaurs, a "Few" Dwarves, a "Pack" of Elves and a "Few" Pegasi

  *Town Buildings:* :bronze: Dwelling, :silver: Dwelling, Mystic Pond

  #next-column(spread: true)

  *Bonus:*
  - One player adds the Speculum Artifact to their hand.
  - One player gains 1~:experience:.

  == Coop Play Rules

  In addition to the Cooperative Mode rules (see page 11, "Cooperative Mode" in the Core Mission Book), reference the attached #link(<coop-campaign-rules>)[Coop Campaign Rules] specific to this campaign.

  == AI Hero Setup

  *Faction:* Necropolis, Inferno, Dungeon

  Refer to the #link(<elixir-of-life-ai>)[table below the map layout] for detailed information about Units and AI Decks.

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:

  *4 × Starting (I) Map Tile*
  - 1 × Rampart (S4)
  - 1 × Inferno (S6)
  - 1 × Necropolis (S1)
  - 1 × Dungeon (S2)

  *4 × Far (II--III) Map Tile*
  - 4 × Castle/Rampart (F10 and choose 3 from: \#F4, F6, \#F8, F9, F11, F12)

  *4 × Near (IV--V) Map Tile*
  - 2 × Castle/Rampart (choose 2 from: \#N3, N6, N8)
  - 1 × Castle (N3)
  - 1 × Dungeon (N5)

  == Heroes Placement

  Place Necropolis, Inferno, and Dungeon Heroes in their respective Faction Towns.
  Place Gelu on the center Field of the Rampart S4 Starting Map Tile.
  Place either Mephala or Clancy on an empty Field of the F10 Map Tile.
  Place the "Pack" of Medusas on the Far Map Tile as indicated in the Scenario map layout.

  == Victory Conditions

  Defeat and capture all enemy Faction Towns.

  == Defeat Conditions

  You lose if any of the following occur:
  - Gelu is defeated in a Combat encounter.
  - You fail to capture the Necropolis and Inferno Faction Towns in a single Round.
  - You fail to capture all Enemy Faction Towns before the end of Round 13.

  == Timed Events

  *1st Round:*
  - Read: "Exercise starts" section.

  *Discovering the Tile with Medusas:*
  - Read: "A quiet trail" section.

  *5th Round:*
  - Read: "The raiders" section.

  *Entering the Field with Pandora's Box:*
  - Read: "Pandora's Box" section.

  *#box[9th and all the following Resource Rounds:]*
  - Read "Continued raids" section.

  *When you complete the Scenario:*
  - Read: "Congratulations! You have passed the Trial! Victory is yours!"

  #next-column(spread: true)

  == Additional Rules

  During this Scenario:
  - Gelu cannot surrender.
    Player 2 can surrender.
    If player 2 is defeated in Combat, lose 5~:gold: and both Heroes gain a :morale_negative: token.
    Player 2 Hero is then placed in any Town or Settlement you control, or on a Field adjacent to Gelu.
  - Your Heroes do not gain Experience past Level 5.
  - You cannot recruit a Secondary Hero.
  - Enemy Heroes stay within their Towns. They do not move.
  - At the Dragon Utopia location, your Hero fights the Gold Dragons Army.
  - Gain 1~:valuables: when you defeat an Enemy Hero Army.
  - *The Obelisks at N3 and N5 are Two-Way Monoliths.*
    Entering one of these Fields transports your Hero to the other Field. *The Obelisks function only if both Necropolis and Inferno Faction Towns have been captured.*
  - *Inferno Town contains a one-way Castle Gate* that will allow the Player to transport themselves to the Obelisk at N3. It works only if the N3 Obelisk was flagged.
  - *Necropolis and Inferno Towns:* The Necropolis and Inferno Towns (on S1 and S6) MUST be attacked and captured in the same Round.
    The Round is determined by when either Map Tile S1 or S6 is entered.
    If this coordinated attack fails, Gelu will lose his cover, and all Enemy Towns will call for immediate reinforcements.
    Gelu is then defeated.
]

#pagebreak()

#v(-3em)

#map("rampart_graduation_exercise.png", width: 18cm, at: (10.64cm, 7.16cm))[
  #label(7.22%, 23.52%)[S4]
  #label(17.78%, 7.29%)["Pack" of]
  #label(18.33%, 11.57%)[Medusas]
  #label(86.66%, 23.48%)[F10]
  #label(19.44%, 58.51%)[N3]
  #label(86.66%, 58.51%)[N5]
  #label(32.78%, 94.4%)[S1]
  #label(80.55%, 94.4%)[S2]
  #label(66.11%, 94.4%)[S6]
]

#v(1fr)

#game-table(
  title: [AI Hero Setup],
  title-gap: 7.2pt,
  height: 12.23cm,
  columns: (15%, 1fr, 1fr, 1fr),
  header: ([Faction], [Units], [AI Deck], [Spells]),
  heights: (2.8cm, 2.8cm, 3.2cm),
  align-cells: left,
  [Necropolis],
    ["Pack" of Zombies \ "Pack" of Wraiths \ "Pack" of Liches \ "Few" Dread Knights \ Walls and Gate],
    [1~×~Might :might-yellow: Card \ 3~×~Magic :magic-yellow: Card],
    [1~×~Resurrection \ 1~×~Haste \ 1~×~Weakness],
  [Inferno],
    ["Pack" of Magogs \ "Pack" of Cerberi \ "Pack" of Pit Lords \ "Few" Efreet \ Walls and Gate],
    [3~×~Might :might-yellow: Card \ 1~×~Magic :magic-yellow: Card],
    [1~×~Fireball],
  [Dungeon],
    ["Pack" of Harpies \ "Pack" of Evil Eyes \ "Pack" of Medusas \ "Few" Manticores \ "Few" Black Dragons \ Walls and Gate],
    [3~×~Might :might-yellow: Card \ 3~×~Magic :magic-yellow: Card],
    [1~×~Magic Arrow \ 1~×~Slow \ 1~×~Sorrow],
) <elixir-of-life-ai>

#v(9.5pt)

#pagebreak()

#columns(2)[
  == The Story

  *Exercise starts*

  To pass this trial, you must defeat everyone in the land by whatever means necessary.
  Good luck, cadet.
  May the Light shine down upon you.

  *A quiet trail*

  The dark and foreboding trail is ominously quiet.
  Suddenly you hear the hissing of hundreds of snakes.
  Before you even get a chance to turn back, more than two dozen Medusae slither out and attack.

  #text(dark-red)[
    - Medusas remain in their spot on the Far Map Tile regardless of how the Map Tile is rotated after discovery.
    - Combat with a "Pack" of Medusas requires no additional :movement-red:.
    - If a Neutral army is also present on this Map Tile, it must be battled separately after the Medusas are defeated.
  ]

  *The raiders*

  Forest Guard rangers must deal with a wide variety of unexpected and troublesome situations.
  There will come times when things will not go as planned.
  This is one of those times.
  Several of your supply trains have been hit by raiders and their contents looted.
  Deal with this situation.
  - #text(dark-red)[Lose: 3~:gold:, 1~:building_materials:, 1~:valuables:.]
  - #text(dark-red)[The difficulty level of every Combat encounter on all *Far Map Tiles increases by one* until the end of the Scenario] (see page 35, "Field Difficulty Level Table" in the Core Rulebook). // no-check-caps

  *Pandora's Box*

  You receive an eerie feeling from the box before you.
  A glow pulsates around it and an odd colored fog issues forth from its cracks.
  #text(dark-red)[
    - Start Combat with a "Pack" of Efreet and a "Pack" of Genies instead of the standard Neutral army.
    - In addition to the Field reward, gain 1~:valuables:.
  ]

  #next-column(spread: true)

  *Continued raids*

  If the Necropolis and Inferno Faction Towns have not been captured yet, raiders continue to disrupt your supply lines.

  #text(dark-red)[
    Depending on the Round, lose from its income:

    - *9th*: 10~:gold:
    - *11th*: 20~:gold:
    - *13th*: 30~:gold:
  ]

  #v(1fr)

  #picture("art/unicorn.jpg", width: 100%)

  #v(3.2pt)
]
