#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [Bloody Grail],
  image: "images/bloody-grail.png",
) <bloody-grail>

#set enum(indent: 0pt)

#columns(2)[
  *Author:* Re4XN

  *Source:* #link("https://discord.com/channels/740870068178649108/1239631918643941509")[Archon Studios Discord]

  _A lady clad in dark robes visits you in your dreams, offering you a golden chalice filled with blood-red wine. Waking up in a cold sweat, you decide to embark on a quest to find this unholy artifact._

  == Scenario Length

  This Scenario is played over 13 Rounds.

  == Player Setup

  *Player Count:* 2 or 4

  *Starting Resources:* 13~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Pack" of the cheapest :bronze: Units
  - A "Few" of the most expensive :bronze: Units

  *Town Buildings:* :bronze: Dwelling

  *Map Tile Pool:* Each player takes 2 random Far (II--III) Map Tiles, one of which must contain a Settlement

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:

  *For a 2-player Scenario:*
  - 2 × Starting (I) Map Tile
  - 4 × Near (IV--V) Map Tile, all of which must contain an Obelisk
  - 4 × Far (II--III) Map Tile, 2 of which must contain a Settlement
  - 1 × Center (VI--VII) Map Tile, which must contain the Grail Field

  *For a 4-player Scenario:*
  - 4 × Starting (I) Map Tile
  - 6 × Near (IV--V) Map Tile, 4 of which must contain an Obelisk
  - 8 × Far (II--III) Map Tile, 4 of which must contain a Settlement
  - 1 × Center (VI--VII) Map Tile, which must contain the Grail Field

  *NOTE:* Before placing the Near Tiles, separate them into 2 piles (with and without an Obelisk). Place them alternately so that the Tiles with an Obelisk are not placed adjacent to each other.

  == Victory Conditions

  To win the Scenario, a Hero must obtain the Grail Token and bring it to their Faction Town.

  == Defeat Conditions

  If the Grail is not obtained at least once by the end of the 13th Round, the game ends, and all players lose the Scenario.

  If the Grail Token has been obtained, the players gain additional time (until the end of the 16th Round) to bring the Grail to their Faction's Town. Otherwise, all players lose the Scenario.

  #next-column(spread: true)

  == Timed Events

  *6th, 9th and 12th Rounds:*
  - Remove all Black Cubes from every Water Wheel and Windmill on the map.
  - All players possessing the title of "#text(cobalt)[Grail Knight]" gain :morale_positive:.
  - All players who do not possess a title gain 2~:morale_negative:.

  == Additional Rules

  Before this Scenario:
  - Split the Artifact Deck by rarity into 3 separate Decks (Minor, Major, and Relic). A player may gain only Minor Artifacts on Starting or Far Tiles, Minor or Major Artifacts on Near Tiles, and Major or Relic Artifacts on Center Tiles.

  During this Scenario:
  - When a player Visits an Obelisk, they _must_ resolve one of the following effects:
    + *[Cleanse]* The player receives one of the following boons, depending on how many Obelisks they have Visited:
      + *[#plain("1st") Obelisk]* You gain a Secondary Hero. Place their model on this Field. If you already have one, gain 6~:gold: instead. Then, choose one enemy player to discard 1 random Card from their hand.
      + *[#plain("2nd") Obelisk]* Increase your :gold:, :building_materials:, or :valuables: income by 1 step.
      + *[#plain("3rd") Obelisk]* Roll 2~:treasure: and choose 1 to resolve; then, gain :morale_positive: and :movement:.
      + *[#plain("4th") Obelisk]* Remove up to 4 Cards from your hand, except Statistic Cards; then, search each corresponding Deck for a Card of your choice and put it in your hand.
    + *[Sacrifice]* Remove a \* Faction Unit Card from your Unit Deck in exchange for:
      + \*:bronze:: Gain 6~:gold:, 3~:building_materials:, and 1~:valuables:. Additionally, if the Unit Card was on the "Pack" side, *Search (4)* the Minor Artifact Deck.
      + \*:silver:: Gain 12~:gold:, 6~:building_materials:, and 2~:valuables:. Additionally, if the Unit Card was on the "Pack" side, *Search (3)* the Major Artifact Deck.
      + \*:golden:: Gain 18~:gold:, 9~:building_materials:, and 3~:valuables:. Additionally, *Search (2)* the Relic Card Deck. Finally, if the Unit Card was on the "Pack" side, *Search (2)* the :azure: Unit Deck; you may Recruit one of these Units for half the cost (rounded down).
  - A player that chooses *Sacrifice* at an Obelisk gains the title of "#text(dark-red)[Blood Knight]." Place a red Faction Cube on their Hero portrait to mark this effect. A #text(dark-red)[Blood Knight] may never choose the *Cleanse* option when Visiting an Obelisk.
  - A player that chooses *Cleanse* at an Obelisk gains the title of "#text(cobalt)[Grail Knight]." Place a blue Faction Cube on their Hero portrait to mark this effect. A #text(cobalt)[Grail Knight] may never choose the *Sacrifice* option when Visiting an Obelisk.
  - When a player chooses *Sacrifice* at an Obelisk, place a number of Faction Cubes on the sacrificed Unit Card and on the Obelisk Field equivalent to the number of times the player has chosen the *Sacrifice* option. For example, if the player is sacrificing for the second time, place 2 Faction Cubes on the Unit Card and 2 Faction Cubes on the Obelisk Field.
  - A player who possesses the title of "#text(cobalt)[Grail Knight]" may, after Visiting an Obelisk, Recruit an enemy Unit sacrificed at that Obelisk for half the cost (rounded down); if a "Pack" was sacrificed, the player may choose to Recruit "Few" instead.
  - If a Unit Recruited at an Obelisk is defeated, remove it.
  - A player who possesses no title or the title of "#text(dark-red)[Blood Knight]" may not use the Diplomacy Ability Card. If a player who possesses no title or the title of "#text(dark-red)[Blood Knight]" draws the Diplomacy Ability Card, they may show it to the other players, then discard it and draw a new Ability Card in its stead.
  - A player who possesses the title of "#text(cobalt)[Grail Knight]" may not use the Diplomacy Ability Card to Recruit Neutral :azure: Units.
  - Whenever an Astrologers Proclaim or Event Card that allows you to Recruit Neutral Units is drawn, ignore it and draw a new Astrologers Proclaim or Event Card.
  - Players can use their Deck of Might & Magic when paying gold to defend their Faction Town.
  - Ignore Combat encounters on the Field with the Grail.
  - Players may not Visit the Field with the Grail Token unless they have already Visited at least two Obelisks or the Grail Token has been taken by any Hero at least once.
  - To obtain the Grail Token, a player’s Hero must spend 2~:movement: on the Field with the Grail.
  - If a player does not possess the title of "#text(dark-red)[Blood Knight]," they must Remove a Faction Unit Card from their Unit Deck immediately after obtaining the Grail Token. This effect can only occur once per player.
  - If another Hero defeats the Hero with the Grail Token, they also take the Grail Token.
  - If a Hero with the Grail Token Surrenders, the Grail Token is placed on the hex where the Hero Surrendered.
  - If a Neutral army defeats the Hero with the Grail Token, the Grail Token is placed on the Field where the Hero was defeated.
  - If a Hero with the Grail Token casts Town Portal or uses the Inferno Faction Castle Gate building, the Grail Token is placed on the hex where the Spell was cast or the building used.
  - The Grail Token behaves like a Permanent Card that does not count towards your hand limit and cannot be discarded; it grants the following effect when played: "∞ Once during each Combat, if the Hero is a #text(dark-red)[Blood Knight], discard a Card to remove up to 2~:damage: from your Units and assign it to enemy Units."
  - A Hero with the Grail Token who possesses the title of "#text(cobalt)[Grail Knight]" may pay 10~:gold: or 3~:valuables: at any Temple map location to cleanse the Grail. Place a blue Faction Cube on the Grail Token to mark this effect.
  - Once cleansed, the Grail Token behaves like a Permanent Card that does not count towards your hand limit and cannot be discarded; it grants the following effect when played: "∞ Once during each Combat Round, if the Hero is a #text(cobalt)[Grail Knight], discard a Card to remove up to 2~:damage: from your Units."

  #v(1fr)

  #align(center, picture("art/bless.png", width: 50%, opacity: 20%))

  #v(1fr)

  #v(10pt)
]

#pagebreak()

#backdrop("art/quiet_eye_of_the_dragon.png", x: 12cm, y: 13.4cm, width: 25.2cm, opacity: 7%)

#map("bloody-grail-2p.png", width: 9.01cm, at: (6cm, 7.85cm))[
  #caption-at(50%, 112.06%)[2-PLAYER SCENARIO]
]

#map("bloody-grail-4p.png", width: 11.64cm, at: (13.6cm, 16.85cm))[
  #caption-at(50%, 109.29%)[4-PLAYER SCENARIO]
]
