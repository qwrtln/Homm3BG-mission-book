#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Dragoncurse Castle],
  image: "images/spells/town_portal.png",
) <dragoncurse-castle>

#columns(2)[
  *Author:* profmamadu

  *Source:* #link("https://discord.com/channels/740870068178649108/1253016693517717714/1253016693517717714")[Archon Studios Discord]

  _The majestic castle on the hill overlooks this rich province, and the local ruler is temporarily missing, leaving only his army to defend the castle walls.
  Both neighboring rulers suddenly decide that these lands are theirs by right and must be secured before the local ruler returns.
  However, legend speaks of a wild dragon bound to this land.
  Will you dismiss the curse as a mere distraction, or can the dragon be tamed to give you the necessary edge over your opponent?_

  == Scenario Length

  This Scenario is played over a maximum of 11 Rounds.

  == Player Setup

  *Player Count:* 2

  *Starting Resources:* 20~:gold:, 4~:building_materials:, 2~:valuables:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - 2 × A "Few" of the cheapest :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  #v(1fr)

  #align(center, picture("art/vision.png", width: per-language(100%, de: 50%), opacity: 20%))

  #next-column()

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 2 × Starting (I) Map Tile
  - 2 × Far (II--III) Map Tile
  - 5 × Near (IV--V) Map Tile
  - 2 × Center (VI--VII) Map Tiles, blindly choosing one with the Random Town Field and the other with a Dragon Utopia Field.

  == Victory Conditions

  When the Random Town is captured for the first time, players continue playing the current Round and then play *one additional final Round*.
  The player controlling the Random Town at the end of that final Round is the winner.

  == Defeat Conditions

  At the end of the 10th Round, if no player controls the Random Town, both players lose the game (_the local ruler returns to the castle and regains control of the province_).
  However, if the Random Town is first captured in the 10th Round, the game proceeds as normal to its additional final Round (in this case, the 11th Round).

  == Timed Events

  *4th and 8th Round:*
  - Remove all Black Cubes from Water Wheels and Windmills on the map.
  - All Heroes gain +1~:movement:
]

#pagebreak()

#columns(2, fill-page: false)[
  == Additional Rules

  During this Scenario:
  - Whenever an Obelisk is Visited for the first time, the Visiting player rolls 2~:resource: and resolves both results.
  - The Random Town is defended by Walls and a Gate when owned by a player, but it only has an Arrow Tower if that player already has a Citadel.
  - Like any other Town, when the Random Town is owned by a player, it is a valid location for that player to:
    - Place a newly Recruited Secondary Hero.
    - Place the Main Hero when defeated.
    - Temporarily transport the army to, for 8~:gold:, when the Random Town is attacked.
  - The first player to Visit the Dragon Utopia (after defeating the defending :azure: Unit(s)) draws Cards from the Neutral Units :azure: Deck until a Dragon not associated with any Faction is drawn.
    The player may immediately Recruit that Dragon for free.

  #next-column(spread: true)

  #v(63pt)

  #align(center, picture("images/spells/earthquake.png", width: 100%, opacity: 20%))
]

#map("dragoncurse-castle.png", width: 14.7cm, at: (10cm, per-language(21.48cm, pl: 20.99cm, cs: 22.03cm, ru: 20.98cm)))
