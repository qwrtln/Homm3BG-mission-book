#import "/lib/book.typ": *

#set text(lang: "de")

#scenario(
  type: [Kooperatives Szenario],
  title: [...],
  image: "images/title.png",
) <your-scenario>

#columns(2)[
  *Autor:* ...

  _... 1--2 zwei Absätze, die in die Geschichte einführen ..._

  == Szenariolänge

  ... Runden

  == Spielervorbereitung

  *Fraktionsanzahl:* ...

  *Startressourcen:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Starteinkommen:* A~:gold:, B~:building_materials:, C~:valuables:

  *Starteinheiten:*
  - Wenige :bronze: ...
  - Rudel :silver: ...
  - :golden:
  - :azure:

  *Startgebäude:* :bronze:-Behausung ...

  *Gebietsvorrat:* Jeder Spieler erhält X [zufällige] Nahe/Ferne Gebiete (A--B) ...

  == Vorbereitung der Karte

  Nehmt die folgenden Gebiete und platziert sie wie in der Abbildung der Karte gezeigt:
  - W × Startgebiet (I)
  - X × Fernes Gebiet (II--III)
  - Y × Nahes Gebiet (IV--V)
  - Z × Zentrales Gebiet (VI--VII)

  == Sieg

  ...

  == Niederlage

  ...

  == Besondere Ereignisse

  *2. Runde:*
  - ...
  - ...

  == Zusätzliche Regeln

  - ...
]

// Benennt eure Karte in assets/maps/ und entfernt die Zeichen //:
// #map("your_map.png", width: 12.6cm)
