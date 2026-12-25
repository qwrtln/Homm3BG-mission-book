#import "/lib/book.typ": *

#scenario(
  type: [Cooperative Scenario],
  title: [Sentinels],
  image: "images/sentinel.png",
) <sentinels>

#columns(2, fill-page: false)[
  *Author:* silence70011

  *Source:* #link("https://discord.com/channels/740870068178649108/1233112440322002964/1233112440322002964")[Archon Studio Discord]

  _There is a world beyond ours, filled with beasts and monsters, barely contained by a formation of four sacred Obelisks.
  But the power of these stones is waning, and a breach is imminent.
  When it happens, only you and your ally will stand between the hordes and the total devastation of these lands._

  == Scenario Length

  12 Rounds

  == Player Setup

  *Player Count:* 2

  *Starting Resources:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 2~:building_materials:, 1~:valuables:

  *Starting Units:*
  - A "Pack" of the cheapest :bronze: Units
  - A "Few" of the most expensive :bronze: Units

  *Town Buildings:* :bronze: Dwelling, Citadel

  *Map Tile Pool:* Each player takes 1 random Near (IV--V) Map Tile and 1 random Far (II--III) Map Tile. These Tiles should not contain any Obelisks.

  *Additional Bonus:* Search (2) the Artifact Deck

  #next-column()

  == Map Setup

  Take the following Map Tiles and arrange them as shown in the Scenario map layout:
  - 2 × Starting (I) Map Tiles
  - 4 × Far (II--III) Map Tiles
  - 4 × Near (IV--V) Map Tiles with the Obelisk Field

  == Victory Conditions

  Defeat all invading armies.

  == Defeat Conditions

  An undefeated enemy army remains at the end of Round 12.

  One of your Towns is captured, or a Main Hero is defeated in a battle (retreat doesn't count).

  == Timed Events

  *6th Round:*
  - Remove all Black Cubes from every Water Wheel, Windmill, and Mystical Garden on the map.
  - Spawn an enemy army following the rules outlined below.

  *7th and 8th Rounds:*
  - Spawn an enemy army following the rules outlined below.

  *9th Round:*
  - Repeat the Timed Events of Round 6.

  *10th Round:*
  - Spawn an enemy army following the rules outlined below.

  == Additional Rules

  - Ignore all yellow borders on Starting Tiles.
  - Players can trade resources when one of the active player's Heroes Visits a trading post or stands on a Field adjacent to an allied Hero.
  - The Hero who defeats an enemy army gains 2~:experience:.
    The victorious player rolls two Treasure Dice and resolves one of them.
  - Additionally, no player can:
    - Attack other Heroes.
    - Capture a Mine or Settlement that is already Flagged.

  == Enemy Spawning and Movement

  - Enemy armies spawn on a random Obelisk Field (use Hero miniatures from Factions not in play).
  - Determine which Obelisk Field by rolling 2 Attack Dice. Apply the results as follows (D1/D2), reroll any 0:
    - +1/+1 = North
    - +1/−1 = East
    - −1/+1 = West
    - −1/−1 = South
  - For a more balanced distribution, in Rounds 7 and 9, only roll the second Attack Die (D2). For D1, take the opposite result from what was rolled in the previous Round.
    Rounds 8 and 10 are entirely random.
  - If the Tile where an enemy is to spawn hasn't been discovered yet, flip it over and orient it as preferred.
  - If there is a Hero on the Field where the enemy spawns, a fight starts immediately.
  - Enemy armies have 3~:movement: per Round.
  - Enemy armies move at the end of every Round, starting with the Round they spawned.
  - Enemy armies move as described in the rulebook (p.~33), but instead of capturing, they destroy everything in their path.
    Place Black Cubes on any Field they pass through, treating those Fields as empty from that point on.
  - If an enemy's movement could go in different directions, the players decide which way they go.

  == Combat with Enemy Armies

  - Fighting enemy armies over more than one Combat Round does not cost :movement:.
  - During a battle with an enemy army, a Hero can retreat whenever a friendly Unit is about to Activate.
    A retreating Main Hero loses all remaining :movement: and is returned to an allied Town or Settlement of their choice, keeping all remaining Units.
  - Retreating Secondary Heroes are removed from the game, but their remaining Units are kept.
  - Killed enemy Units do not respawn.

  == Boss Army

  - In Round 10, a Boss Army spawns. It is different from previous armies because it is Reinforced from a fixed pool of Neutral Units (Reinforcement pool = number in brackets in the table below).
  - At the beginning of the 2nd Combat Round and every following Round, 2 Units Reinforce the remaining army from the shuffled reinforcement pool (up to a maximum of 5 Units) to continue the fight until either the player retreats or every Neutral Unit from the Reinforcement pool is killed. _If the number of enemy Units at the beginning of a Round is 1 or lower, draw up to a total of 4 Units (i.e., there are always 4 or 5 enemy Units on the board after Reinforcing, if available)._
  - Place the Reinforcing Units on the enemy backline, starting from the left with the lowest Initiative (:unit_ranged: Units first). If necessary, continue on the next line in the same order.
  - When a player retreats, the enemy army draws up to a minimum of 4 Units and takes these as starting Units to the next fight.
]

#map("sentinels.png", width: 8.4cm, at: (15.5cm, per-language(7.51cm, pl: 8.04cm, fr: 6.53cm, cs: 8.55cm, de: 8.1cm, ru: 9.06cm)))

#v(1fr)

#v(4pt)

#game-table(
  title: [Strength of Enemy Armies],
  height: 10.19cm,
  columns: (per-language(15%, ru: 18%), 1fr, 1fr, 1fr),
  header: ([], [Rounds 6 + 7], [Rounds 8 + 9], [Round 10]),
  heights: 1.4cm,
  [Easy],
    [:bronze::silver::silver::silver::golden:],
    [:silver::silver::silver::golden::golden:],
    [:silver::silver::golden::azure:#mark \ (2:bronze:, 4:silver:, 3:golden:, 1:azure:)],
  [Normal],
    [:silver::silver::silver::golden::golden:],
    [:silver::silver::silver::golden::azure:],
    [:golden::golden::golden::azure:#mark \ (2:silver:, 7:golden:, 1:azure:)],
  [Hard],
    [:silver::silver::golden::golden::golden:],
    [:silver::silver::golden::golden::azure:],
    [:golden::golden::azure::azure:#mark \ (2:silver:, 6:golden:, 2:azure:)],
  [Impossible],
    [:silver::golden::golden::golden::golden:],
    [:golden::golden::golden::golden::azure:],
    [:golden::azure::azure::azure:#mark \ (7:golden:, 3:azure:)],
)

#v(1fr)

#marked-note[Always 1 Unit of Azure Dragons (starting Units of Boss Army). The rest is random.]
