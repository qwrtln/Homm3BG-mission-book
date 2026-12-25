#import "/lib/book.typ": *

#scenario(
  type: [Cooperative Scenario],
  title: [The Valley of Wild Magic],
  image: "images/spells/magic_mirror.png",
) <the-valley-of-wild-magic>

#columns(2, fill-page: false)[
  *Author:* Wololoeren

  _The old ley-lines in the Valley of Wild Magic have ruptured.
  From each broken seam, hostile life pours forth in ever-thickening tides.
  The waves come without mercy: the first are a test, the last are intent on annihilation.
  Form your lines and fight as one -- the valley will not be sealed by lone blades._

  == Scenario Length

  This Scenario is played over 14 Rounds.

  == Player Setup

  *Player Count:* 1--7

  *Starting Resources:* 4~:gold:, 5~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Pack" of chosen :bronze: Units
  - Search (2) the :bronze: Neutral Deck.

  *Town Buildings:* :building_special_tent: Building, City Hall.

  *Map Tile Pool:* Each player takes their Faction's Starting (I) Map Tile and 2 Far (II--III) Map Tiles.

  == Map Setup

  Take the following Map Tiles (_P_ stands for the number of players):
  - _P_ × Starting (I) Map Tile
  - 2#emph[P] × Far (II--III) Map Tile
  - 7 × Near (IV--V) Map Tile, _P_ of which must contain an Obelisk.
    If not enough are available, treat Witch Huts as Obelisks.
    The remaining 7 − _P_ are random.

  Arrange the 7 Near (IV--V) Map Tiles into the flower shape shown in the Scenario map layout, then hand each player their Starting Map Tile and 2 Far Map Tiles.

  == Victory Conditions

  Collect _P_ × 5 Gems between all players by the end of Round 14 (see Difficulty Settings for additional requirements).

  == Defeat Conditions

  The required number of Gems has not been collected by the end of Round 14.

  == Timed Events

  *4th and 8th Rounds:*
  - Remove all Black Cubes from every Starting Map Tile.

  *13th and 14th Rounds:*
  - Place a Black Cube on every revealed Obelisk.

  == Additional Rules

  === EVOKER SPELLS

  - At the beginning of Round 1, before placing Starting Map Tiles, Search (4) the Spell Deck _P_ times. Players collectively decide which of the revealed Spells to keep as *Evoker Spells*, then place the chosen Spells next to the Map, spread out and face up.
  - After drafting the Evoker Spells, each player places their Starting Map Tile and their Main Hero on it.
  - Once per Round, players may pay 1~:building_materials: to cast an Evoker Spell.
    No other player may cast the same Evoker Spell in that same Round.
    A player may do this even while another player is the active player or is fighting.
    The casting player counts as the current player for that Spell.
    An Evoker Spell can only be empowered by Cards from the casting player's hand.
    Evoker Spells do not count towards the Spell limit.
  - Whenever a player would Search (X) the Spell Deck, they may instead take any one Evoker Spell into their hand and Search (X) for its replacement.

  === COMBAT ON OBELISK FIELDS

  - Combat on an Obelisk Field is fought against 1~:azure: Unit, plus 1 additional :azure: Unit for every Black Cube already placed on that Field.
  - Combat on an Obelisk Field can be fought multiple times.
  - After winning Combat on an Obelisk Field, place a Black Cube on that Field, then move the Hero back to the last Field they visited before the Combat.
  - If Combat on an Obelisk Field would have 6 or more Units, replace every Unit above the #plain("5th") with an Initiative Stack Token.
  - Extending Combat on an Obelisk Field does not require :movement:, but the Hero loses all remaining :movement: after the Combat ends.
  - Winning Combat on an Obelisk Field rewards 1~:experience: and 1 Gem for every Unit and Stack Token defeated.

  === OTHER RULES

  - Use Faction Cubes of a Faction not in play to track Gems.
  - Combat on a Level V Field cannot be resolved with Quick Combat, and rewards 1 Gem in addition to :experience:.
  #next-column()

  - Players may exchange Artifacts and Spells from their hands, as well as Units and Resources, if their Main Heroes are standing on adjacent Fields or both are standing in their own Town or Settlement.
  - A player standing on a Trading Post may send Resources to any other player.

  #v(-5.7pt)

  #game-table(
    title: [Difficulty Settings],
    narrow: true,
    height: 11.21cm,
    width: 93%,
    columns: (30%, 1fr),
    header: ([Difficulty], [Scenario Changes]),
    header-height: 1.6cm,
    heights: (1.6cm, 1.6cm, 2.2cm, 1.8cm),
    [Easy], [Obelisk Fights have :golden: Units instead of :azure: Units.],
    [Normal], [No Change.],
    [Hard], [Add 1~:azure: Unit to every Obelisk Fight. Collect an additional 10 Gems.],
    [Impossible], [Add 2~:azure: Units to every Obelisk Fight. Collect an additional 20 Gems.],
  )

  #v(1fr)

  #map("the_valley_of_wild_magic.png", width: 80%, caption: [MAP LAYOUT], caption-size: 9.96pt)

  #v(22pt)
]
