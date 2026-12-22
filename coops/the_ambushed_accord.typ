#import "/lib/book.typ": *

#scenario(
  type: [Cooperative Scenario],
  title: [The Ambushed Accord],
  image: "images/earth_magic.png",
) <the-ambushed-accord>

#columns(2)[
  *Author:* Wololoeren

  _The war had dragged on far too long. Armies were shattered, lands burned, and hope had dwindled to barely a whisper. At last, the rival lords agreed to set aside their grievances and forge an Accord — a fragile peace born of desperation. \
  Messengers rode beneath white banners, oaths were sworn, and for the first time in years, the clash of steel gave way to uneasy silence. Yet peace has its own enemies. \
  As the allied hosts gathered in the valley of Laren's Cross, dawn broke with the sound of horns — not of welcome, but of war. \
  Out of the mist, enemy armies struck with deadly precision. Someone had betrayed the Accord. \ Now, surrounded and outnumbered, the fate of your alliance lies in your hands. Stand together — or fall alone._

  == Scenario Length

  14 Rounds

  == Player Setup

  *Player Count:* 2--6

  *Starting Resources:* 2~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 0~:valuables:

  *Starting Units:*
  - 2 × Search (2) the :bronze: Neutral Deck.

  *Additional Bonus:* 1 × :morale_positive:

  *Town Buildings:* City Hall

  *Map Tile Pool:* Every player takes 2 random Far (II--III) Map Tiles and 2 random Near (IV--V) Map Tiles.

  *Obelisk:* Roll :resource: and :treasure: then resolve 1.

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - _P_ × Starting (I) Map Tiles
  - 1 × Center (VI–VII) Map Tile

  == Victory Conditions

  Every player must defeat the Level VII Neutral Army.

  == Timed Events

  *2nd Round:*
  - Build either :building_special_tent: or #glyph("building_special_gears", size: 12pt) for free, ignoring any prerequisite buildings.
    Prerequisite buildings are not granted and must be built separately to use their effects.

  *End of 4th Round:*
  - *One player* must fight a Timed Event Fight of 5~×~:bronze:.

  *End of 7th Round:*
  - *One player* must fight a Timed Event Fight of 4~×~:silver:.

  *End of 9th Round:*
  - *One player* must fight a Timed Event Fight of 3~×~:golden:.

  *End of 11th Round:*
  - *One player* must fight a Timed Event Fight of 2~×~:azure:.

  *End of 13th Round:*
  - *One player* must fight a Timed Event Fight of 3~×~:azure:.

  #colbreak()

  == Additional Rules

  === Timed Event Fights

  - For games with 1--3 players, only one player needs to fight each Timed Event Fight. The players may decide which eligible player will fight.
  - For games with 4 or more players, *two players* must each fight a Timed Event Fight when the event occurs.
  - Players are not eligible to fight a Timed Event Fight if they have already won more Timed Event Fights than another player, or if they have no Units.
  - Defeating a Timed Event Fight grants a free :morale_positive:.
  - If a player is defeated in a Timed Event Fight, their Hero is sent back to their Town with no Units. The remaining Units must be defeated by another player. If no player is eligible to fight, players lose the Scenario.

  === Other Rules

  - Collaboratively pay _P_~×~5~:gold:, _P_~×~3~:building_materials: and _P_~×~:valuables: to reveal the Center Map Tile (_P_ stands for the number of players), e.g., 4 players must pay 20~:gold:, 12~:building_materials:, and 4~:valuables:.
  - At the end of every Astrologers Round, players must decide which player gets a free :morale_positive:.
  - Players may exchange Artifacts and Spells from their hands, as well as Units and Resources, if their Main Heroes are standing on adjacent Fields or if both Heroes are in their own Towns or on an Obelisk.
  - Once a player defeats the Level VII Neutral Army, their Heroes are removed from the Map.
    They are no longer eligible to fight Timed Event Fights.

  #game-table(
    title: [Difficulty Settings],
    narrow: true,
    columns: (28%, 1fr),
    header: ([Difficulty], [Changes to #box[Timed] Event Fights]),
    heights: (1.6cm, 1.6cm, 2.2cm, 1.8cm),
    [Easy], [Remove a Unit from every Timed Event Fight.],
    [Normal], [No Change],
    [Hard], [Add an Initiative Stack Token#mark[1] to a random Unit of the fights on Rounds 4, 7 and 9.],
    [Impossible], [Add two random Stack Tokens#mark[1] to two Units in all fights.],
  )

  #marked-note[1][See Naval-Battles Mission Book for details.]
]

#map("the_ambushed_accord_px.png", width: 6.41cm, at: (10.5cm, 23.8cm))[
  #caption-at(74.95%, 65.51%)[P1]
  #caption-at(81.18%, 34.49%)[P2]
  #caption-at(56.24%, 12.78%)[P3]
  #caption-at(25.05%, 23.63%)[P4]
  #caption-at(18.82%, 54.65%)[P5]
  #caption-at(43.76%, 76.37%)[P6]
]
