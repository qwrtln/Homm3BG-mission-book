#import "/lib/book.typ": *

#scenario(
  type: [Cooperative Scenario],
  title: [The Ambushed Accord],
  image: "images/skills/earth_magic.png",
) <the-ambushed-accord>

#show: closer.with(per-language(100%, "text spacing"))

#columns(2, fill-page: false)[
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
  - P × Starting (I) Map Tiles
  - 1 × Center (VI--VII) Map Tile

  == Victory Conditions

  Every player must defeat the Level VII Neutral Army.

  == Timed Events

  *2nd Round:*
  - Build either :building_special_tent: or :building_special_gears-12: for free, ignoring any prerequisite buildings.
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

  #next-column()

  == Additional Rules

  === TIMED EVENT FIGHTS

  - For games with 1--3 players, only one player needs to fight each Timed Event Fight. The players may decide which eligible player will fight.
  - For games with 4 or more players, *two players* must each fight a Timed Event Fight when the event occurs.
  - Players are not eligible to fight a Timed Event Fight if they have already won more Timed Event Fights than another player, or if they have no Units.
  - Defeating a Timed Event Fight grants a free :morale_positive:.
  - If a player is defeated in a Timed Event Fight, their Hero is sent back to their Town with no Units. The remaining Units must be defeated by another player. If no player is eligible to fight, players lose the Scenario.

  === OTHER RULES

  - Collaboratively pay _P_~×~5~:gold:, _P_~×~3~:building_materials: and _P_~×~:valuables: to reveal the Center Map Tile (_P_ stands for the number of players), e.g., 4 players must pay 20~:gold:, 12~:building_materials:, and 4~:valuables:.
  - At the end of every Astrologers Round, players must decide which player gets a free :morale_positive:.
  #next-column()

  - Players may exchange Artifacts and Spells from their hands, as well as Units and Resources, if their Main Heroes are standing on adjacent Fields or if both Heroes are in their own Towns or on an Obelisk.
  - Once a player defeats the Level VII Neutral Army, their Heroes are removed from the Map.
    They are no longer eligible to fight Timed Event Fights.

  #v(-5.7pt)

  #game-table(
    title: [Difficulty Settings],
    narrow: true,
    height: per-language(11.21cm, "height of the table"),
    width: 93%,
    columns: (28%, 1fr),
    header: ([Difficulty], [Changes to #box[Timed] Event Fights]),
    header-height: 1.6cm,
    heights: per-language((1.6cm, 1.6cm, 2.2cm, 1.8cm), "row heights of the table"),
    [Easy], [Remove a Unit from every Timed Event Fight.],
    [Normal], [No Change],
    [Hard], [Add an Initiative Stack Token#mark to a #box[random] Unit of the fights on Rounds 4, 7 and 9.],
    [Impossible], [Add two random Stack Tokens#mark to two Units in all fights.],
  )

  #marked-note[See Naval-Battles Mission Book for details.]
]

#map("the_ambushed_accord_px.png", width: 6.41cm, at: (10.5cm, per-language(23.8cm, "y of the picture the_ambushed_accord_px")))[
  #label(74.95%, 65.5%, color: sky-blue, size: 9.96pt)[P1]
  #label(81.18%, 34.48%, color: sky-blue, size: 9.96pt)[P2]
  #label(56.23%, 12.74%, color: sky-blue, size: 9.96pt)[P3]
  #label(25.05%, 23.62%, color: sky-blue, size: 9.96pt)[P4]
  #label(18.81%, 54.61%, color: sky-blue, size: 9.96pt)[P5]
  #label(43.76%, 76.33%, color: sky-blue, size: 9.96pt)[P6]
]
