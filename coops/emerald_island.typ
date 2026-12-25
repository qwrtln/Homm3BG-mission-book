#import "/lib/book.typ": *

#scenario(
  type: [Cooperative Scenario],
  title: [Emerald Island],
  image: "images/skills/logistics.png",
) <emerald-island>

#columns(2, fill-page: false)[
  *Author:* Invoceusse

  *Source:* #link("https://discord.com/channels/740870068178649108/1222679455261261986")[Archon Studio Discord]

  _Lord Markham has decided to organize a treasure hunt and you and your friends are going to take part.
  But hurry up! Other teams are also on the trail, and one of them is almost finished!
  And above all, beware: it seems that a creature identified as a dragon lurks on this island!_

  == Scenario Length

  This Scenario is played over 8 Rounds.

  == Player Setup

  *Player Count:* 1 -- 4

  *Starting Resources:* 5~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Pack" of chosen :bronze: Units
  - A "Few" chosen :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  *Map Tile Pool:* If you wish, you can distribute the II--III Tiles equally to each player rather than laying them out as proposed.

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tile
  - 4P × Far (II--III) Map Tile

  == Victory Conditions

  Flag all Mines and Settlements. (Don't forget the Building Materials Mine in Tile I. Each Tile II--III contains one Mine or Settlement with a Level III fight.)

  == Defeat Conditions

  There are unflagged Mines or Settlements left in map at the end of Round 8.

  == Timed Events

  *5th Round:*
  - Gain again the result of one Field with a Black Cube.

  == Additional Rules

  - Ignore any yellow lines between Tiles I (but not between Tiles I and Tiles II--III).
  - You can't build a :golden: Dwelling.
  - You can give Units to another player, even outside your Turn, if one of your Heroes is:
    - On the same Map Tile as another player's Hero.
    - In another player's Town.
    - Next to another player's Hero.
  - If you have no Units in your Unit Deck (after a battle or if you do not keep at least one Unit), return all your Units to your Faction's Unit pool (even if another player has one or more of your Units). This includes Units you've previously given to another player.
  #next-column()

  - When in another player's Town, you may Recruit or Reinforce their Units, either for them or for yourself. You need the other player's permission for it. Corresponding Dwellings or Citadel must be built to do so.
  - For the last Mine/Settlement battle, add a :golden: Neutral Unit. You have unlimited Turns for this battle. You can't use Expert Diplomacy to skip this battle!
  #next-column()

  - The first time you reach Level IV, gain your second specialty.
  - When you reach Level IV, move your Token on the Level tracker to Level III.
  - Additionally, no player can:
    - Attack other Heroes.
    - Capture a Mine or Settlement that is already Flagged.
]

#backdrop("art/ammo_cart.png", x: 11.16cm, y: per-language(18.49cm, fr: 19.21cm, cs: 19.21cm, de: 20.23cm, ru: 17.72cm), width: 25.2cm, opacity: 7%)

#map("emerald-1.png", width: 4.2cm, at: (5.7cm, per-language(12.24cm, pl: 13.06cm, fr: 12.7cm, cs: 12.7cm, de: 13.4cm, ru: 11.72cm)), caption: [1-PLAYER SCENARIO])
#map("emerald-2.png", width: 5.25cm, at: (14.24cm, per-language(12.24cm, pl: 13.06cm, fr: 12.7cm, cs: 12.7cm, de: 13.4cm, ru: 11.72cm)), caption: [2-PLAYER SCENARIO])
#map("emerald-3.png", width: 7.35cm, at: (6.22cm, per-language(20.87cm, pl: 21.28cm, fr: 21.11cm, cs: 21.11cm, de: 21.45cm, ru: 20.62cm)), caption: [3-PLAYER SCENARIO], caption-x: 42.9%)
#map("emerald-4.png", width: 9.66cm, at: (14.87cm, per-language(21.08cm, pl: 21.49cm, fr: 21.32cm, cs: 21.32cm, de: 21.66cm, ru: 20.83cm)), caption: [4-PLAYER SCENARIO], caption-x: 43.1%)
