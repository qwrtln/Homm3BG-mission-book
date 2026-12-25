#import "/lib/book.typ": *

#scenario(
  type: [Inferno Campaign − Dungeons and Devils],
  title: [3\. Deal With the Devil],
  image: "images/spells/fire_wall.png",
) <inferno-deal-with-the-devil>

#show: closer.with(fr: 85%)

#columns(2, fill-page: false)[
  *Author:* Tm335

  *Source:* #link("https://discord.com/channels/740870068178649108/1253923753981902939/1253923753981902939")[Archon Studios Discord]

  _Queen Catherine has liberated Steadwick.
  A Kreegan envoy has been sent to the royal court asking for one million gold ransom in return for the captive we hold, King Roland Ironfist of Erathia.
  They were unwilling to pay.
  It appears they are going to attempt to rescue Roland.
  We are deep within Eeofol.
  We are Clan Kreelah.
  They will never take our captive, and they will never take Kleesive.
  Prepare for battle!_

  == Scenario Length

  This Scenario plays out over 14 Rounds.

  == Player Setup

  *Faction:* Inferno

  *Faction Hero:* Choose any

  *Starting Resources:* 15~:gold:, 3~:building_materials:, 1~:valuables:

  *Starting Income:* 10~:gold:, 0~:building_materials:, 0~:valuables:

  *Starting Units:*
  - A "Few" Magogs
  - A "Pack" of Familiars
  - A "Pack" of Cerebri

  *Town Buildings:* :bronze: Dwelling, :silver: Dwelling, City Hall, Citadel

  *Bonus:* Gain a War Machine of your choice.

  == AI Hero Setup

  *Faction:* Castle, Rampart

  Refer to the #link(<steadwicks-fall-ai>)[table below the map layout] for detailed information about Units and AI Decks.

  == Map Setup

  Take the following Map Tiles and set them up as shown in the Scenario map layout:

  *3 × Starting (I) Map Tile*
  - 1 × Inferno (S6)
  - 1 × Castle (S3)
  - 1 × Rampart (S4)

  *7 × Far (II--III) Map Tile*
  - 3 × Inferno (F16, F17, F18)
  - 3 × Castle (F3, \#F4, F6)
  - 1 × Rampart (F12)

  *1 × Near (IV--V) Map Tile*
  - 1 × Inferno (N12)

  == Heroes Placement

  The Enemy Charging Rampart Hero \#1 starts on the center Field of the S4 Starting Map Tile.

  The Enemy Charging Castle Hero \#1 starts on the center Field of S3 Starting Map Tile.

  Place your Hero on the center Field of the S6 Inferno Starting Map Tile.

  == Victory Conditions

  Defend your main fortress, Kleesive, from all Charging Enemy Heros, and from the Final Charging Army.

  == Defeat Conditions

  You lose if any of the following occur:
  - You lose one Combat encounter with your Main Hero.
    Surrender is not an option.
  - Clan Kreelah fails to defend Kleesive against the Enemy Charging Heros attempting to rescue your captive King Roland.

  == Timed Events

  *1st Round:*
  - Read "Refusal" section.

  *2nd Round:*
  - Read "Enemy at the gates" section.

  *3rd Round:*
  - Read "Scout Report" section.

  *4th Round:*
  - The first armies will attack this Round and next Round. Prepare your defenses!

  *7th Round:*
  - The Enemy Castle Charging Hero \#2 appears on the Settlement Field of the F3 Tile or on the center Field of S3 Starting Map Tile (your choice).
  - The Enemy Rampart Charging Hero \#2 appears on the center Field of the S4 Starting Map Tile.

  *10th Round:*
  - The second armies will attack this Round and next Round. Prepare your defenses!

  *12th Round:*
  - The Final Charging Enemy Army appears on the Settlement Field of the F3 Tile.
    This army has 4~:movement: per Turn.

  *14th Round:*
  - The Final Charging Army will attack this Round.
    We must hold Kleesive at all costs!

  *When you complete the Scenario:*
  - Read: "Congratulations! You have defended Kleesive and are victorious!"

  == Additional Rules

  During this "Inferno" Campaign Scenario, the following rules apply:
  - Your Main Hero can only travel in Inferno Map Tiles. You cannot enter any other Map Tile type.
  - You cannot recruit a Secondary Hero.
  - You cannot attack Enemy Charging Heroes. You can only defend against them while inside of Kleesive.
  - Gain 3~:gold: when you defeat a Charging Hero's Army.
  - If an Enemy Charging Hero enters a Map Tile or Field that your Main Hero is on (exception is if you are in
    your Inferno city Kleesive), or if a charging Hero attacks Kleesive and you are not present in your city
    of Kleesive, you are immediately transported back to Kleesive, you lose any remaining Movement Points
    you have, lose 3~:gold:, gain :morale_negative:, and randomly discard 1 Card from your hand.
  - Enemy Charging Heroes move only 2~:movement:. The Final Charging Army moves 4~:movement:. They take the shortest
    route to Kleesive. If you own a Mine in a Map Tile they enter, they will capture the Mine (but will not
    "backtrack" to do so), and then continue along the shortest route to Kleesive. They ignore everything
    else. They also make use of Stables 1~:movement: bonus.
  - Enemy Charging Heros always move amongst each to not "block" each other's paths (thus slowing each
    other down). The Enemy Charging Hero that can get closest to Kleesive will move before any others.
  - Castle and Rampart already have all Mines controlled in their territory (non-Inferno Map Tiles). Place enemy
    Cubes on all of their Mines.
  - Your Walls, Gates, and Arrow Tower in Kleesive are rebuilt after each battle.

  #next-column(spread: true)

  - Enemy :unit_flying: Units will fly over Walls and Gates to attack your Units whenever possible.
  - Enemy :unit_ranged: Units will always attack the Arrow Tower once there are no other :unit_ranged: Units to attack.
  - Enemy Units will always attack your Units if possible. Only when that is not possible, then the Gate,
    and then Walls will be attacked.
  #next-column(spread: true)

  - During Combat with AI, treat Artifacts in Skill Decks just like Abilities.
    The "Sword of Hellfire" will be used in attacks and retaliation attacks.
    It is not used when attacking Walls or Gates, and remains in effect on the Unit.
    "Shield of the Damned" takes effect when any Charging Army Unit takes attack or retaliation damage.
    If the AI Skill Card advises to "do it again", the Artifacts are not played again immediately, but instead are played as soon as the next Unit is able to use them.
]

#backdrop("art/inferno.png", x: 10.5cm, y: 18.31cm, width: 17.85cm, opacity: 17%)

#map("inferno_deal_with_the_devil.png", width: 18cm, at: (10.5cm, per-language(18.49cm, pl: 18.62cm, fr: 20.36cm, cs: 15.96cm, ru: 18.11cm)))[
  #label(8.33%, 5.64%)[S4]
  #label(38.89%, 5.29%)[\#F4]
  #label(70%, 23.35%)[F17]
  #label(83.34%, 31.51%)[Kleesive]
  #label(83.34%, 37.42%)[S6]
  #label(88.34%, 85.48%)[N12]
  #label(68.89%, 94.32%)[F16]
  #label(51.67%, 76.57%)[F18]
  #label(33.33%, 94.34%)[F12]
  #label(11.11%, 101.74%)[S3]
  #label(0.56%, 59.57%)[F3]
  #label(23.89%, 37.39%)[F6]
]

#pagebreak()

#balanced-columns[
  #set text(costs: (orphan: 0%))

  == The Story

  *Refusal*

  Queen Catherine Ironfist refuses our ransom demand, and they are amassing armies for a rescue operation.
  Clan Kreelah, prepare our defenses!
  Protect Kleesive at all costs.
  We have the advantage.

  *Enemy at the gates*

  Castle and AvLee armies will be at our gates soon.
  They must come through the volcanic corridor to our east.
  We cannot meet them in battle on the field, we must defend from within Kleesive, where their magic is diminished on this cursed ground. // no-check-caps

  *Scout Report*

  Our scouts have reported that the enemy has acquired 2 very powerful major artifacts with the help of local seers.
  They are fools to think these will help them overcome our Kreegan fortress.
]

// The table is so tall that it reaches a little into the bottom margin.
#place(bottom, dy: 20pt, game-table(
    title: [AI Hero Setup],
    title-gap: 7.6pt,
    height: 19.11cm,
    columns: per-language((12%, 25%, 1fr, 28%), fr: (12%, 27%, 1fr, 27%)),
    header: ([Enemy], [Units], [AI Deck], [Artifacts/Abilities]),
    heights: (2.8cm, 2.8cm, 2.8cm, 2.8cm, 4.4cm),
    align-dark: left,
    align-cells: left,
    [Rampart Charging Army \#1],
      ["Few" Unicorns \ "Pack" of Pegasi \ "Pack" of Elves \ "Pack" of Dwarves \ "Few" Centaurs],
      [3~×~Might :might-yellow-12: Card \ 2~×~Skill :skill-yellow: Card \ \ _Armies use the same Deck. Reshuffle after every Combat._],
      [1~×~Shield~of~the~Damned _(Top~effect)_ \ 1~×~Sword~of~Hellfire _(Top~effect)_ \ \ _Armies use the same Deck.~Reshuffle after \ every Combat._],
    [Castle Charging Army \#1],
      ["Few" Champions \ "Pack" of Zealots \ "Pack" of Griffins \ "Pack" of Elves \ "Pack" of Marksmen],
      above, above,
    [Rampart Charging Army \#2],
      ["Pack" of Unicorns \ "Pack" of Dendroids \ "Few" Pegasi \ "Pack" of Elves \ "Pack" of Dwarves],
      above, above,
    [Castle Charging Army \#2],
      ["Pack" of Champions \ "Pack" of Zealots \ "Few" Crusaders \ "Few" Griffins \ "Pack" of Halberdiers],
      above, above,
    [Final Charging Army],
      ["Few" Archangels \ "Pack" of Unicorns \ "Pack" of Champions \ "Pack" of Zealots \ "Pack" of Griffins \ Ballista War Machine],
      [3~×~Might :might-yellow-12: Card \ 3~×~Skill :skill-yellow: Card],
      [1~×~Shield~of~the~Damned _(Top~effect)_ \ 1~×~Sword~of~Hellfire _(Top~effect)_ \ 1~×~Ballistics _(Basic \ effect)_ \ 1~×~First~Aid _(Expert \ effect)_],
  )) <steadwicks-fall-ai>
