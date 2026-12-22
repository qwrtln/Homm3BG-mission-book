#import "/lib/book.typ": *

#scenario(
  type: [Clash Scenario],
  title: [The Hunt],
  image: "images/slayer.png",
) <the-hunt>

#columns(2)[
  *Author:* Mateusz "MATMOT" Motyka

  *Source:* #link("https://boardgamegeek.com/filepage/277736/clash-scenario-the-hunt-v10")[BoardGameGeek]

  _The land quivers under the reign of the fearsome Dragon.
  The one who dares to slay this monstrous beast shall ascend to the throne, crowned as the rightful ruler of the shattered kingdom._

  == Scenario Length

  This Scenario is played over 14 Rounds.

  == Player Setup

  *Player Count:* 2 or 3

  *Starting Resources:* 15~:gold:, 4~:building_materials:, 2~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Pack" of the cheapest :bronze: Units
  - A "Few" of the most expensive :bronze: Units

  *Town Buildings:* :bronze: Dwelling, City Hall

  *Map Tile Pool:* Each player takes 1 random Far (II--III) Map Tile

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout.

  *For a 2-player Scenario:*
  - 2 × Starting (I) Map Tile
  - 2 × Far (II--III) Map Tile
  - 2 × Near (IV--V) Map Tile
  - 1 × Center (VI--VII) Map Tile

  #next-column(spread: true)

  *For a 3-player Scenario:*
  - 3 × Starting (I) Map Tile
  - 3 × Far (II--III) Map Tile
  - 3 × Near (IV--V) Map Tile
  - 1 × Center (VI--VII) Map Tile

  == Victory Conditions

  Slay the Dragon Boss with your Main Hero.

  == Defeat Conditions

  If the Dragon Boss still lives at the end of the 14th Round, all players lose the Scenario.

  == Timed Events

  *4th, 8th and 12th Rounds:*
  - Remove all Black Cubes from all the Water Wheels, Windmills and Mystical Gardens on the map.

  == Additional Rules

  Before the start of this Scenario:
  - Select one of the Dragons from the boss list: Azure Dragon, Crystal Dragon, Rust Dragon, or Faerie Dragon.
    You can choose randomly by picking one of the four shuffled Statistic Cards: _Attack_ -- Azure, _Defense_ -- Crystal, _Knowledge_ -- Rust, _Power_ -- Faerie.
  - Place a Black Cube or a Miniature representing the Dragon in the center of the Center Map Tile.

  #next-column(spread: true)

  During this Scenario:
  - Only a Main Hero can kill the Dragon.
  - The final battle with the Dragon occurs at the center Field of the Center Map Tile.
    Please refer to the encounter rules specified in the rules of the selected Dragon Boss.
  - While fighting a Dragon Boss, ignore Gorgon's special ability.
  - Heroes are unable to retreat from battles with the Dragon Boss.
  - When each player Visits an Obelisk, they can choose to roll a Treasure Die or receive 1~:experience:.
  - Players can Visit each Obelisk only once.
    Afterwards, they must place their Faction Cube on the Field.
  - In the boss encounter, there is no battle Round limit.

  #next-column(spread: true)

  #map("the-hunt-2.png", width: 100%, caption: [2-PLAYER SCENARIO], caption-size: 9.96pt)

  #map("the-hunt-3.png", width: 12.23cm, at: (11cm, 20.34cm))[
    #caption-at(50%, 104.08%)[3-PLAYER SCENARIO]
  ]
]

#pagebreak()

#beside("art/azure_dragon.jpg", width: 5.92cm)[
  *BOSS: AZURE DRAGON*

  #v(6pt)

  _Little is known of the Azure Dragon.
  It is both rare and mighty, thus few have seen it, and fewer still have survived its attacks.
  This powerful creature is not much bigger than most dragons, but is said to be capable of enduring prolonged physical attack.
  It is said those standing face-to-face with an Azure Dragon tend to freeze from pure fear._

  #v(6pt)

  *Fighting the Azure Dragon:*
  + Place the Azure Dragon Miniature/Card on the battlefield.
    Ignore its ability.
  + Prepare a pile of discarded Artifacts and shuffle it.

  #v(6pt)

  *Rules:*
  - _Hoarding Tendency:_ At the start of each Turn, randomly choose a Card from the shuffled pile of discarded Artifacts.
    If the Artifact is:
    - A weapon: The Dragon gains one Breath attack that targets three creatures in a row.
      The Unit directly hit in the middle suffers full damage, while the Units on both sides suffer 3~:damage: less.
    - A piece of armor, shield, or clothing: The Dragon gains 3~:defense:, represented with spare Faction Cubes.
      Remove them after they have absorbed damage.
    - A trinket: The Azure Dragon roars and summons an ice storm, causing all creatures to freeze in fear.
      This results in every Unit moving only 1 Field per Round, while the Azure Dragon can fly to any Field on the Combat Board.
  - The Azure Dragon is immune to all Spells cast against it.
  - Buffs and enhancements cast on player's Units remain effective.
]

#v(18pt)

#pad(bottom: -12pt, game-table(
  height: 4.59cm,
  columns: (1fr, 1fr, 1fr, 1fr),
  header: ([#glyph("bronze", size: 20pt) Easy], [#glyph("silver", size: 20pt) Normal], [#glyph("golden", size: 20pt) Hard], [#glyph("azure", size: 20pt) Impossible]),
  heights: 1.8cm,
  dark-column: false,
  [No additional \ changes], [:hp: 22], [:hp: 30], [:hp: 40 \ +2~:attack-yellow: \ +2~:defense-yellow:],
))

#pagebreak()

#beside("art/crystal_dragon.jpg", width: 5.92cm)[
  *BOSS: CRYSTAL DRAGON*

  #v(6pt)

  _Made entirely from red crystal and brought to life through magical means, the Crystal Dragon is literally semitransparent, lit from the center by its magical heart.
  Used frequently as a training tool for young dragon slayers, many wizards also create these creatures for the crystal they shed._

  #v(6pt)

  *Fighting the Crystal Dragon:*
  + Place the Crystal Dragon Miniature/Card on the battlefield.
    Ignore its ability.
  + Place two Gold Golems and two Diamond Golems on the battlefield.

  #v(6pt)

  *Rules:*
  - At the start of every battle Round, check if any of the Golems were removed in the previous Round.
    If so, spawn one new Diamond or Gold Golem (chosen randomly) in the last row of the battlefield.
  - _Golem Devour:_ The Crystal Dragon can consume Golems to regain health.
    During its Turn, if the Crystal Dragon is adjacent to a Golem, it can choose to consume it, removing a certain amount of :damage: based on the type of Golem consumed:
    - Consuming a Gold Golem: Remove 2~:damage:.
    - Consuming a Diamond Golem: Remove 4~:damage:.

      *Note:* The Crystal Dragon can only consume one Golem per Turn.
  - Golem Abilities: Gold and Diamond Golems do not possess any additional abilities beyond those specified on their Cards.
    They primarily serve as fodder for the Crystal Dragon's health regeneration.
  - The Crystal Dragon _retaliates twice_ per battle Round.
]

#v(20.5pt)

#pad(bottom: -12pt, game-table(
  height: 5.61cm,
  columns: (1fr, 1fr, 1fr, 1fr),
  header: ([#glyph("bronze", size: 20pt) Easy], [#glyph("silver", size: 20pt) Normal], [#glyph("golden", size: 20pt) Hard], [#glyph("azure", size: 20pt) Impossible]),
  heights: 2.8cm,
  dark-column: false,
  [No additional \ changes],
    [:hp: 22],
    [:hp: 26 \ +1 Retaliation],
    [:hp: 32 \ +1 Retaliation \ Remove additional 2~:damage-yellow: by \ consuming Golems],
))

#pagebreak()

#beside("art/rust_dragon.jpg", width: 5.92cm)[
  *BOSS: RUST DRAGON #text(size: 8pt)[REQUIRES FORTRESS EXPANSION]*

  #v(6pt)

  _Rust Dragons are known to hunt Gorgons, and live and feed in sulfur mines.
  With this appetite, Rust Dragons spew a concentrated acid as their primary attack.
  This acid is capable of eating through the strongest armor, lowering the defense of its target while inflicting further damage._

  #v(6pt)

  *Fighting the Rust Dragon:*
  + Place the Rust Dragon Miniature/Card on the battlefield.
    Ignore its ability.
  + Prepare four spare M&M Deck Cards to mark pools of acid.

  #v(6pt)

  *Rules:*
  - The Rust Dragon is immune to basic Spells.
  - _Corrosive Vomit:_ The Rust Dragon has a powerful crowd control ability that allows it to spew four pools of sulfuric acid onto the battlefield _at the beginning_ of each Combat Round.
    Use M&M Deck Cards placed face down to mark their locations.
  - The Rust Dragon cannot place pools on the same Fields as in the previous Round.
    Mark the Fields with spare Faction Cubes to indicate where the pools were located.
  - The pools of sulfuric acid block battlefield Fields and impede movement for one Round only.
    They serve as Obstacles for both players and the Dragon.
  - The Rust Dragon's passive ability, _Corrosion_, decreases an enemy Unit's armor by 2 with each attack.
    Place a spare Faction Cube on the Unit's Card to indicate this effect.
    Corrosion stacks up to \-4~:defense:.

  #v(5em)
]

#v(8.4pt)

#pad(bottom: -12pt, game-table(
  height: 5.1cm,
  columns: (1fr, 1fr, 1fr, 1fr),
  header: ([#glyph("bronze", size: 20pt) Easy], [#glyph("silver", size: 20pt) Normal], [#glyph("golden", size: 20pt) Hard], [#glyph("azure", size: 20pt) Impossible]),
  heights: 2.5cm,
  dark-column: false,
  [No additional \ changes], [:hp: 20], [:hp: 32], [:hp: 40 \ +1 to Corrosion armor decrease],
))

#pagebreak()

#beside("art/faerie_dragon.jpg", width: 5.54cm)[
  *BOSS: FAERIE DRAGON #text(size: 8pt)[REQUIRES RAMPART EXPANSION]*

  #v(6pt)

  _Faerie Dragons are deceptively cute, but in truth, are mischievous tricksters.
  Little is known about these notorious troublemakers.
  What is known is found more in storybooks than magical tomes.
  Some say they are invisible.
  Some say they can cast spells.
  Some say Magic Mirror is one of their natural defensive traits._

  #v(6pt)

  *Fighting the Faerie Dragon:*
  + Place 2 Faerie Dragon Cards on the battlefield.
    Ignore their abilities.
  + Place 1 Dendroid Card from the :silver: Neutral Units Deck onto the battlefield, and place 3 additional Cards face down to represent the other 3 Dendroids.

  #v(6pt)

  *Rules:*
  - The Faerie Dragon is immune to basic Spells.
  - The Faerie Dragon can cast up to two different Spells per battle Round.
  - All Spells are displayed visibly next to the Combat Board:
    + The first Spell is _Lightning_.
    + The second Spell is _Cure_.
    + For the third Spell, the Faerie Dragon randomly picks an expert Spell from the Spell Deck, excluding Map :map: Spells.
      If a Map :map: Spell is picked, draw another Spell.
  - _Trickster:_ In the first Round of the battle, the first targeted Faerie Dragon is a mere mirage.
    It inflicts damage, but disappears from the battlefield when hit by an enemy.
  - Dendroids' Ability: Each Dendroid holds a key to the Faerie Dragon's power.
    After the second Dendroid dies, start removing one Spell from the Faerie Dragon's spellbook, beginning with the third Spell.
    Decrease the dragon's Spell Empowerment :empower: by one (starting from its maximum) upon vanquishing the #plain("2nd"), #plain("3rd"), and #plain("4th") Dendroids.
    When there are no Dendroids left, the dragon loses the ability to cast Spells.
]

#v(15.5pt)

#pad(bottom: -12pt, game-table(
  height: 4.08cm,
  columns: (1fr, 1fr, 1fr, 1fr),
  header: ([#glyph("bronze", size: 20pt) Easy], [#glyph("silver", size: 20pt) Normal], [#glyph("golden", size: 20pt) Hard], [#glyph("azure", size: 20pt) Impossible]),
  heights: 1.6cm,
  dark-column: false,
  [No additional \ changes], [:hp: 18], [:hp: 26], [:hp: 32 \ +1 Mirage],
))
