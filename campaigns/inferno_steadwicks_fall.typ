#import "/lib/book.typ": *

#scenario(
  type: [Inferno Campaign − Dungeons and Devils],
  title: [2\. Steadwick's Fall],
  image: "images/spells/fire_wall.png",
) <inferno-steadwicks-fall>

#show: closer.with(per-language(100%, "text spacing"))

#columns(2)[
  *Author:* Tm335

  *Source:* #link("https://discord.com/channels/740870068178649108/1246353361456861276/1246353361456861276")[Archon Studios Discord]

  _Catherine Ironfist has enlisted aid from Bracada and AvLee.
  She knows we are close to Steadwick.
  We must occupy Steadwick before she arrives.
  Once we own Erathia's capitol, not even Catherine Ironfist will wrench it from our hands._

  == Scenario Length

  16 Rounds

  == Player Setup

  *Faction:* Inferno

  *Faction Hero:* Choose any

  *Starting Resources:* 15~:gold:, 1~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Few" Troglodytes
  - A "Few" Evil Eyes
  - A "Pack" of Familiars

  *Town Buildings:* :bronze: Dwelling, :silver: Dwelling

  *Bonus:* Choose one of the following options:
  - Add a "Pack" of Harpies to your hand.
  - Add a "Pack" of Magogs to your hand.
  - Add an Ammo Cart to your hand.
  - Search (4) the Spell Deck.

  == AI Hero Setup

  *General Kendal (Castle):*
  - *Army:*
    - A "Pack" of Archangels
    - A "Pack" of Champions
    - A "Pack" of Zealots
    - A "Pack" of Crusaders
    - A "Pack" of Griffins
    - A Ballista War Machine
  - *AI Deck:*
    - 5 × Might :might-12: Card
    - 1 × Magic :magic: Card
    - 3 × Skill :skill: Card
  - *Spells:*
    - 2 × Haste
  - *Abilities:*
    - Artillery#footnote[For General Kendal, the Artillery Ability Card always resolves the Expert effect and the Ballista War Machine Activates every time the Artillery Ability Card is drawn, as well as at the beginning of a Combat Round.]

  *Charging Heroes (Rampart, Tower, Castle):*
  - *Army:*
    Neutral Army one Level higher than your Hero Level (Max Level VI)#footnote[See page 35, "Field Difficulty Level Table" in the Core Rulebook, for further details on the number of Neutral Units you have to draw for this Neutral Army.]
  - *AI Deck:*
    - 2 × :might-12: Might Card
    - 2 × :magic: Magic Card
  - *Spells:*
    - 2 × Slow#footnote[All the Charging Heroes' Enemies use the same AI and Spell Decks. Reset them after every Combat.]

  == Map Setup

  Take the following Map Tiles and set them up as shown in the Scenario map layout:

  *2 × Starting (I) Map Tiles*
  - 1 × Inferno (S6)
  - 1 × Castle (S3)

  *6 × Far (II--III) Map Tiles*
  - 1 × Castle (F3)
  - 1 × Rampart (F10)
  - 1 × Dungeon (F2)
  - 1 × Tower (\#F1)
  - 1 × Rampart (choose from: F11, F12)
  - 1 × Necropolis (choose from: F4, \#F6, F7)

  *4 × Near (IV--V) Map Tiles*
  - 2 × Castle (N3, choose from: \#N3, N6)
  - 1 × Rampart (N8)
  - 1 × Necropolis (N4)

  == Heroes Placement

  The Enemy Hero General Kendal is represented by a Castle Faction Hero model and appears on the center Field of the S3 Starting Map Tile.

  The Castle Charging Hero is represented by a Castle Faction Hero model and appears on (and owns) the Settlement of the F3 Map Tile.

  The Rampart Charging Hero is represented by a Rampart Faction Hero model and appears on (and owns) the Settlement of the F10 Map Tile.

  The Tower Charging Hero is represented by one Tower Faction Hero model and appears on (and owns) the Settlement of the \#F1 Map Tile.

  Place your Main Hero on the center Field of the Inferno Starting S6 Map Tile.

  Place your Secondary Hero, represented by one Dungeon Faction Hero model of your choice, on the Settlement of the F2 Map Tile. This Settlement produces no resources.

  == Victory Conditions

  Capture all Enemy Settlements (F3, F10, \#F1) and Steadwick (S3) before Queen Catherine Ironfist arrives at the end of Round 16.

  == Defeat Conditions

  You lose if any of the following occur:
  - You lose one Combat encounter with your Main Hero (Surrendering costs 10~:gold:, and does not count as a defeat).
  - You lose your Faction Town on the S6 Map Tile.
  - You run out of time -- you have time till the end of Round 16.

  == Timed Events

  *1st Round:*
  - Read "Congratulations" section.

  *2nd Round:*
  - Read "News" section.

  *5th Round:*
  - Read: "First Report" section.

  *10th Round:*
  - For any Enemy Settlements (F3, F10, \#F1) that have not been defeated, an additional Enemy
    Charging Hero of that Faction appears on each Settlement at the beginning of this Round.

  *11th Round:*
  - Read "Second Report" section.

  *13th Round:*
  - Read "First Warning" section.

  *15th Round:*
  - Read "Second Warning" section.

  #per-language(none, "break before '16th Round:'")

  *16th Round:*
  - Read "The Ending" section *at the end of the Round*.

  *When you complete the Scenario:*
  - Read: "Congratulations! You captured Steadwick and are victorious!"

  == Additional Rules

  During this "Inferno" Campaign Scenario, the following rules apply:
  - General Kendal does not move and only waits in his Town. He starts with Walls, Gate,
    and Arrow Tower on his side of the Combat Board.
  - The difficulty Level of every Combat encounter on the map increases by one till the end of the Scenario
    (see page 35, "Field Difficulty Level Table" in the Core Rulebook).
  - The Enemy Charging Heroes have only 2 Movement Points, instead of 3. They ignore everything else
    (including Mines and Settlements if possible) and go straight for the player's Faction Town (on Map Tile S6).
    They do not pursue the player directly, but if they happen to be on the same Map Tile, they will
    attack the player's Main Hero (not Secondary).
  - The borders on the Castle Starting Map Tile S3 cannot be crossed by any means until
    all Enemy Settlements (F3, F10, \#F1) have been defeated.
  - Gain 2~:valuables: every time you defeat Enemy Charging Heroes.
  - Obelisks give you 1~:valuables: and function as a "Castle Gate" location (only if you have the "Castle Gate" built in your Town).

  == The Story

  *Congratulations*

  You are to be congratulated on your progress so far.
  You have laid waste to Eastern Erathia, and are now within striking distance of the Erathian capital of Steadwick.
  You must capture the capital quickly!

  *News*

  Not only have Bracada and AvLee sent reinforcements, but we have received news that Queen Catherine Ironfist is marching a sizeable army from the south.
  We must control the capital and its garrisons before she arrives.

  You have just received a report on the progress of Queen Catherine.
  Forces from Nighon and Eeofol are attempting to delay her march to Steadwick, but doubt that they can delay her more than two or three months.

  *First Report*

  You receive a report from the south.
  Queen Catherine's forces have been sufficiently delayed, allowing you at least two months more to reach the capitol, but our own forces have suffered significant losses.
  Do not let their sacrifice go to waste.

  *Second Report*

  You receive a report from the south.
  Our forces continue to throw themselves in the path of Queen Catherine's armies, yet she continues to march northward.
  You have, at most, three or four weeks before she can reach the capital.

  *First Warning*

  Queen Catherine's march continues -- her forces are just two weeks away.
  If you do not hurry, we will not have time to secure the capital before her arrival.

  *Second Warning*

  Your scouts report sighting Queen Catherine's army seven days to the southwest.
  If she reaches the capitol before you, all is lost.

  *The Ending*

  This morning, a massive army lead by Queen Catherine Ironfist arrived at the Erathian capitol of Steadwick.
  We have no choice but to retreat our forces.
  You have failed us... miserably.

  #text(dark-red)[If Steadwick has not been captured, the Scenario is lost!]
]

#pagebreak()

#backdrop("art/fire_shield.png", x: 10.5cm, y: 14.1cm, width: 17.85cm, opacity: 7%)

#map("inferno_steadwicks_fall.png", width: 18cm, at: (10.5cm, 14.85cm))[
  #label(16.67%, 46.72%)[N3]
  #label(24.45%, 92.81%)[\#F1]
  #label(83.34%, 5.56%)[F10]
  #label(96.11%, 46.74%)[S6]
  #label(48.89%, 94.4%)[F3]
  #label(88.34%, 94.42%)[F2]
  #label(11.11%, 1.01%)[Steadwick]
  #label(11.11%, 5.58%)[S3]
  #label(41.67%, 9.02%)[Rampart \ Map Tiles]
  #label(68.89%, 90.02%)[Necropolis \ Map Tiles]
  #label(11.11%, per-language(54.25%, "y of the Castle label on the map"))[Castle \ Map Tiles]
]
