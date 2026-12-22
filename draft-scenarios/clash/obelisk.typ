#import "/lib/book.typ": *
#show: no-single-lines

#scenario(
  type: [Clash Scenario],
  title: [The Obelisk],
  image: "images/obelisk.png",
) <obelisk>

#columns(2)[
  *Author:* Pinkerton, biigrick, Laamakala

  *Source:* #link("https://discord.com/channels/740870068178649108/1232319328049954826")[Archon Studio's Discord]

  _The map is torn, the path unclear — but the obelisks call. Rally your armies, master your magic, and stake your claim before another hero takes the prize._

  == Scenario Length

  This Scenario plays out over 8-10 Rounds.

  == Player Setup

  *Player Count:* 2-6 FFA or Alliance

  Choose starting *Resources, Income, Units* and *Town Buildings* from any Scenario.

  *Map Tile Pool:* Each player takes 2 random Far (II--III) Map Tiles.

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tiles
  - 7 × Near (IV--V) Map Tiles (4 with Obelisks)

  == Victory Condition

  The game ends when one or more Victory Conditions are met: Player who
  - starts their turn controlling three or more Obelisks or
  - controls three or more Obelisks at the end of Round 10,

  wins the game. If none of the Victory Conditions are met or in the case of a tie, the Player controlling the Center Obelisk wins the game.

  == Timed Events

  *3rd, 6th and 8th Rounds:*
  - Remove all Black Cubes from the Map.

  == Additional Rules

  - *Obelisk:* If you are the first Player to flag the Obelisk, choose one adjacent Visitable Field and gain its reward.
  - Any Hero starting their turn on a Far Tile gains +1~:movement:.
  - You may add any Additional Rules from other Scenarios.

  #v(1fr)

  #map("obelisk.png", width: 100%, caption: [SCENARIO MAP LAYOUT])

  #v(1fr)
]
