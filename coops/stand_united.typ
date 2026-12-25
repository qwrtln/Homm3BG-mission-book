#import "/lib/book.typ": *
#scenario(
  type: [Cooperative Scenario],
  title: [Stand United],
  image: "images/skills/interference.png",
) <stand-united>

#show: closer.with(cs: 90%)

#columns(2, fill-page: false)[
  *Author:* NeuroN

  *Source:* #link("https://discord.com/channels/740870068178649108/1332731339614453802/1332731339614453802")[Archon Studio Discord]

  _Evil Dragon Lords threaten the entire Enroth. Heroes, with their armies united, march against them in an epic final stand._

  == Scenario Length

  This Scenario is played over 9 Rounds.

  == Player Setup

  *Player Count:* 2--4

  *Starting Resources:* 6~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Few" of the cheapest :bronze: Units
  - A "Few" of the cheapest :silver: Units

  *Town Buildings:* :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tile
  - P × Far (II--III) Map Tile
  - P × Near (IV--V) Map Tile, all of which must contain an Obelisk
  - 1 × Center (VI--VII) Map Tile which must contain a Dragon Utopia

  #per-language(none, cs: colbreak())

  == AI Enemy Setup

  *Enemy Deck:* 6 × Might Card, 4 × Magic Card, 4 × Skill Card

  *Enemy Spells:* 1 × Fireball, 1 × Lightning Bolt, 1 × Weakness, 1 × Curse

  *Enemy Skill:* Sorcery

  == Victory Conditions

  All players win the Scenario when each player has won a fight in the Dragon Utopia.

  == Defeat Conditions

  If at least one player has failed to defeat the Dragon Utopia by the end of Round 9, the Scenario is lost.

  == Timed Events

  *4th Round:*
  - Roll a :resource: and resolve the result.

  *6th Round:*
  - Repeat the event of Round 4.

  *8th Round:*
  - Repeat the event of Round 4.

  == Additional Rules

  - Remove both Azure Dragons Cards from the :azure: Neutral Units Deck and set one of them aside for later use.
  - Players cannot recruit Secondary Heroes.
  - Level VII Combat cannot be skipped by Diplomacy or any other means.
  - Players can use their Build Token to initiate trade with one other chosen player. The two players can freely exchange Resources and can exchange Artifacts or Spells from their hand as if their Heroes were adjacent.
  - During the game, players assemble a shared army. Every player can field Units from the shared army during Combat (shared Units' :map: abilities can be activated each Round by only one player). // no-check-caps
  - Upon flagging an Obelisk, discard the top Card from each Neutral Units Deck except :azure:. You can recruit one of these Units. Units recruited this way go into the shared army.
  - During Combat at the Dragon Utopia, one of the Neutral :azure: Units is always the Azure Dragon and the Neutral army uses the AI Deck. Reshuffle the AI Deck and AI Spell Deck at the end of Combat.
  - After winning Combat at the Dragon Utopia, no Faction Cube is placed on the Dragon Utopia Field. The victorious player puts one of their surviving Faction Units into the shared army and can redistribute their remaining Resources among other players, after which that player gets removed from the game.

  #next-column(spread: true)

  #v(per-language(0pt, pl: 55pt))

  #map("stand_united_2p.png", width: 70%, caption: [2-PLAYER SCENARIO], caption-size: 9.96pt)
]

#backdrop("art/cove_part.png", x: 15.8cm, y: per-language(18.17cm, pl: 18.68cm, fr: 17.66cm, cs: 18.9cm, de: 17.66cm, ru: 16.14cm), width: 10.5cm, opacity: 15%)

#map("stand_united_3p.png", width: 8.87cm, at: (15cm, per-language(16.61cm, pl: 17.12cm, fr: 15.6cm, cs: 16.33cm, de: 16.1cm, ru: 14.57cm)))[
  #caption-at(50%, 109.31%)[3-PLAYER SCENARIO]
]

#map("stand_united_4p.png", width: 9.56cm, at: (6.5cm, per-language(23.11cm, fr: 22.6cm, cs: 22.83cm, de: 22.6cm, ru: 21.07cm)))[
  #caption-at(50%, 109.31%)[4-PLAYER SCENARIO]
]
