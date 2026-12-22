#import "/lib/book.typ": *
#show: no-single-lines

#scenario(
  type: [Clash Scenario],
  title: [King of the Hill],
  image: "images/kingofthehill.png",
) <king-of-the-hill>

#columns(2, fill-page: false)[
  *Author:* KABLAMIO & Cantila

  *Source:* #link("https://discord.com/channels/1275490124301467799/1284428969369665631")[KABLAMIO's Discord]

  _All eyes turn to the Hill — where legends rise and empires fall. Fight for it, claim it, and prove you’re worthy to rule._

  == Scenario Length

  This Scenario plays out over 6 Rounds.

  == Player Setup

  *Player Count:* 2 -- 3

  *Starting Resources:* 22~:gold:, 5~:building_materials:

  *Starting Income:* 15~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Few" of the cheapest :silver: Units

  *Town Buildings:*
  - :bronze: Dwelling

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout (_P_ stands for the number of players):
  - P × Starting (I) Map Tile
  - P × Far (II--III) Map Tiles
  - P × Near (IV--V) Map Tiles
  - Center Map Tile (C1 or C3)
  - Custom Center Map Tile (See Map Layout)

  == Victory Points

  At the end of Round 6, the player with the most Victory Points (VP) wins.
  Players get VPs for:
  - 6 VP for the player controlling the "The Hill" at the end of the game
  - _R_-1 VPs for starting your turn on "The Hill", where _R_ is the Round number
  - 2 VP for winning a Combat against another player
  - 1 VP for losing a Combat against another player
  - −2 VP for retreating from a Combat

  == Timed Events

  *2nd Round:*
  - Gain Secondary Hero for free.

  *3rd Round:*
  - Build Citadel for free. If you already had it, gain 1 VP.

  *4th Round:*
  - Build :silver: dwelling for free. If you already had it, gain 2 VP.

  *5th Round:*
  - Build :golden: dwelling for free. If you already had it, gain 3 VP.

  == Additional Rules

  - Every Round is a resource Round -- _(do not draw Astrologer's Cards)_.
  - Players can't attack their opponent's starting Town.
  - Players can only attack another player once each turn.
  - Players do not lose gold for losing or retreating from any Combat.
  - Secondary Heroes act as Main Heroes, with full Deck access and 3~:movement:.
  - After losing a Combat, the defeated Hero is moved to its starting Town.
  - After PvP Combat, both players gain their lost :bronze: and :silver: Faction Units back.
  - The player controlling "The Hill" may #glyph("pay", size: 8pt) 6~:gold: and 6~:building_materials: to gain Walls and Arrow Tower until their next turn.
  - Level VI and VII Combats cannot be skipped.
  - "The Hill" Combat reward: Recruit one Neutral Unit you defeated for free.
  - *Obelisks:* Search (2) :artifact:.
  - *Dragon Utopias:* On Center Map Tile a Hero can spend 1~:movement: to teleport to Dragon Utopia. After Flagging Dragon Utopia, gain 10~:gold: and resolve all rewards from adjacent Fields. You may also recruit one defeated Neutral Unit for free.

  #next-column(spread: true)

  == Optional Rules

  - After winning a Neutral Combat, you may Recruit one of the defeated Neutral Units for half the recruitment :gold: rounded up (you may use only one Neutral Unit Recruited this way in a Combat).
  - When a Unit with :defense: is attacked but suffers no :damage:, it gains a Corrosion token. That token is removed when that Unit takes damage.
  - Additional Trading Post actions:
    - You may Search (2) :artifact: and #glyph("pay", size: 8pt) 6~:gold: for minor, 8~:gold: for major, or 11~:gold: for Relic.
    - For 2 × _X_+2 :gold:, you may remove *any* Card from your hand or discard (#emph[X]is the amount of times you have used this mode).
  - Split the :artifact: and Spell Decks as depicted in the Tournament Book.
  - In a 2-player game when a player gains VPs for controlling the Hill, that player also has to place 1~:damage: to their most expensive Unit.
]

#map("king_of_the_hill-3p.png", width: 9cm, at: (15cm, 21.61cm))[
  #blocked-field(52%, 34.87%, 90deg, size: 0.8cm)
  #blocked-field(28%, 65.37%, 90deg, size: 0.8cm)
  #blocked-field(64.22%, 72.75%, 90deg, size: 0.8cm)
  #label(94.44%, 11.27%)[C1/C3]
  #caption-at(48.11%, 56.17%, weight: "regular")[The]
  #caption-at(48.11%, 59.68%, weight: "regular")[Hill]
  #caption-at(48.89%, 116.55%, size: 11.96pt)[3-PLAYER SCENARIO]
]

#map("king_of_the_hill-2p.png", width: 9cm, at: (6.1cm, 21.41cm))[
  #blocked-field(71.11%, 37.97%, 90deg, size: 0.8cm)
  #blocked-field(28.89%, 53.89%, 90deg, size: 0.8cm)
  #label(74.44%, 95.13%)[C1/C3]
  #caption-at(50.11%, 43.85%, weight: "regular")[The]
  #caption-at(50.11%, 47.49%, weight: "regular")[Hill]
  #caption-at(50%, 115.19%, size: 11.96pt)[2-PLAYER SCENARIO]
]
