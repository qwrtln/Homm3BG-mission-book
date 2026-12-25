#import "/lib/book.typ": *
#scenario(
  type: [Inferno Campaign − Dungeons and Devils],
  title: [1\. A Devilish Plan],
  image: "images/spells/fire_wall.png",
  campaign: [Dungeons and Devils],
) <inferno-devilish-plan>

#columns(2)[
  *Author:* Tm335

  *Source:* #link("https://discord.com/channels/740870068178649108/1243057664666238996/1243057664666238996")[Archon Studios Discord]

  _A large elvish population inhabits Erathia's southeastern coast.
  Green and gold dragons, native to the region, augment their military strength.
  Before we conquer this region, and detour our forces to Steadwick, we must annihilate these dragons.
  Our Kreegan allies from Eeofol requested the honor of this mission.
  The Kreegans are fierce warriors.
  They will enjoy the slaughter._

  == Scenario Length

  13 Rounds

  == Player Setup

  *Faction:* Inferno

  *Faction Hero:* Choose any

  *Starting Resources:* 15~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Pack" of Familiars
  - A "Few" Magogs

  *Town Buildings:* :bronze: Dwelling, City Hall

  *Bonus:* Choose one of the following options:
  - Add a "Slayer" Spell to your hand
  - Add the "Armor of Wonder" Artifact to your hand
  - Reinforce Magogs and gain 1~:valuables:

  == AI Hero Setup

  *Gold Dragons Army (Rampart):*
  - *Army:*
    - A "Pack" of Gold Dragons
    - A "Pack" of Unicorns
    - A "Pack" of Dendroids
    - A "Pack" of Centaurs

  *Ivor (Rampart):*
  - *Army:*
    - A "Few" Elves
    - Neutral Army at the same Level as your Hero#footnote[See page 35, "Field Difficulty Level Table" in the Core Rulebook, for further details on the number of Neutral Units you have to draw for this Neutral Army.]
  - *AI Deck:*
    - 1 × Might :might-12: Card
    - 2 × Magic :magic: Card
    - 1 × Skill :skill: Card
  - *Spells:*
    - 1 × Precision#footnote[It resolves on the first :unit_ranged: Unit able to make a :unit_ranged: attack]
    - 1 × Magic Arrow
  - *Abilities:* Archery (always Basic effect)

  #v(1fr)

  #align(center, picture("art/slayer.png", width: per-language(50%, "width of the picture slayer"), opacity: 20%))

  #v(1fr)

  #per-language(none, "break before 'Map Setup'")

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:

  *2 × Starting (I) Map Tiles*
  - 1 × Inferno (S6)
  - 1 × Rampart (S4)

  *3 × Far (II--III) Map Tiles*
  - #box[2 × Inferno (choose from: F16--F18, \#F10)]
  - 1 × Rampart (choose from: F10--F12)

  *2 × Near (IV--V) Map Tiles*
  - 2 × Rampart (N7, N8)

  *1 × Center (VI--VII) Map Tile*
  - 1 × Dragon Utopia Center Map Tile (C1)

  == Heroes Placement

  The Enemy Hero is represented by one Rampart Faction Hero model of your choice
  and appears in the center Field of the S4 Starting Map Tile.

  Place your Hero in the center Field of the Inferno Starting Map Tile.

  == Victory Conditions

  Defeat the Enemy Hero and the Gold Dragons Armies.

  == Defeat Conditions

  You lose if any of the following occur:
  - You lose one Combat encounter.
  - You fail to defeat the Enemy Hero and the Gold Dragons Armies by the end of Round 13.

  #backdrop("art/fire_magic.png", x: 5cm, y: per-language(25.32cm, "y of the picture fire_magic"), width: 3.82cm, opacity: 20%)

  #next-column()

  == Timed Events

  *1st Round:*
  - Read "Introduction" section.

  *2nd Round:*
  - Read "The Queen" section.

  *9th Round:*
  - Reinforce the "Few" Elves in Ivor's army to a "Pack" of Elves.
  - Add an Ammo Cart to Ivor's Army.

  *10th Round:*
  - Add an Arrow Tower to Ivor's Army.

  *13th Round:*
  - At the end of the Round, if both the Enemy Hero and the Gold Dragons Armies are not defeated, all is lost -- you lose!

  *When you complete the Scenario:*
  - Read: "Congratulations! You have completed your quest to kill the fearsome beast, and can claim victory!"

  == Additional Rules

  During this "Inferno" Campaign Scenario, the following rules apply:
  - Your Hero does not gain Experience past Level 5.
  - The Enemy Hero does not move and only waits in their Town. They start with Walls and a Gate on their side of the Combat Board.
  - The N7 Map Tile cannot be entered until Ivor is defeated.
  - At the Dragon Utopia location, your Hero fights the Gold Dragons Army.
  - The "Castle Gate" cannot be built.
  - If your Hero Visits an Obelisk, you may Search (2) the Ability Deck, the Artifact Deck, or the Spell Deck.
]

#pagebreak()

#v(-2em)

#map("inferno_devilish_plan.png", width: 18cm, at: (10.64cm, 7.89cm))[
  #label(11.11%, 4.55%)[N8]
  #label(72.22%, 6.17%)[N7]
  #label(per-language(27.78%, "x of the Inferno label on the map"), 98.07%)[Inferno \ Map Tiles]
]

#columns(2)[
  #v(1fr)

  == The Story

  #v(15pt)

  #on-page(x: 15.9cm, y: per-language(17.27cm, "y of the picture efreet"), picture("art/efreet.jpg", width: 7.23cm))

  *Introduction*

  Our underlings have done well.
  They have managed to raise a volcano and erect a fort in a sparsely populated forest just outside of Erathia's border.
  While the Dungeon Overlords make their way underground toward the Erathian capitol, you must strike at their allies, the elves of AvLee.

  *The Queen*

  The Gold Dragon Queen is a powerful ally of AvLee.
  You must find her lair and see to her demise, as this will greatly weaken the elves and make them less of a threat to our plans to destroy Erathia.
  Go now, and make us proud!
]
