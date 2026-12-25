#import "/lib/book.typ": *

#chapter(title: [Competitive Play], image: "images/spells/haste.png") <competitive-play>

#show: closer.with(per-language(100%, "text spacing"))

#v(11.5pt)

#columns(2)[
  We've compiled some custom rules and best practices for fair competitive play.
  They are intended for Clash Scenarios, where they reduce randomness and the luck factor.
  Keep in mind that these are just the *opinions of the authors* of this book.
  Enjoy!

  == Magic Arrows

  Except for the Magic Arrow, each Spell appears exactly twice in the Spell Deck.
  After players prepare their starting M&M Decks, it is recommended to remove Magic Arrows from the Spell Deck until no more than two remain.

  == _(Optional)_~Guaranteed~Settlement

  When distributing Far Tiles (II--III) between players, each player's pool of Map Tiles must include one Settlement.

  == _(Optional)_ War Machines as Artifacts

  Before the match, shuffle one Card of each War Machine into the Artifact Deck (or the Major Artifact Deck, if you split it as in Tournament Mode).

  == Round One Mulligan

  At the start of your turn in the 1st Round, you may once reshuffle your hand back into your M&M Deck and draw a new starting hand.

  == Trading Post

  Although rules as written state that you can remove only one Card from your hand while visiting a Trading Post, it is recommended to allow removing as many as you like.

  == Tier V--VII Combat on Hard+ \ Difficulty

  Treat Level V--VII Combats as one difficulty step lower when playing on Hard or Impossible.
  For example, a Level VII Combat on Hard will be against 2 × :azure: Neutral Units.

  == Victory Points

  When playing with the optional Victory Points from the Tournament book, the following rules apply (unless overruled by the Scenario):
  - Faction Towns grant 1 VP.
  - Possessing the Grail at the end of the match grants 3 VPs. If the Grail was transported to that player's Faction Town, it grants 5 VPs instead.
  - Capturing a Dragon Utopia grants 3 VPs.

  == Combat with Neutral Units

  During Combat with Neutral Units in Clash Scenarios, if a player decides to deploy their Units only on one half (left or right) of the Combat Board, the player positioning the Neutral Units must do the same.

  Placing Neutral Units far apart only makes the other player waste :movement:, which slows the game down.
  The exception to this rule is when there are three Neutral :unit_ground: or :unit_flying: Units to position, as all of them must go to the front line.
  See examples that follow.
]

#pagebreak()

// The last line reaches a little into the bottom margin.
#block(height: 695pt, breakable: false, grid(
  columns: (183.7pt, 183.7pt), column-gutter: 47.6pt, row-gutter: 11pt,
  inset: (left: 47.6pt),
  picture-with-text("examples/battle_good.png")[Neutral Units are positioned correctly.],
  picture-with-text("examples/battle_bad.png")[Not allowed: the Necropolis Units are on the left half, so the Peasants must start there too.],
  picture-with-text("examples/battle_exception.png")[*Exception:* Three non-:unit_ranged: Units must be positioned on the front line.],
  picture-with-text("examples/battle_ranged_bad.png")[The Boars must occupy one of the green Fields.],
))
