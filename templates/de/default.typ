#import "/lib/book.typ": *

#set text(lang: "de")

// Kopiert diese Datei nach draft-scenarios/coops/, clash/ oder alliances/ und ersetzt jedes "..."
// So wird das Szenario registriert: docs/scenarios.md. Was die Befehle tun: docs/typst.md.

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

  *Zusätzlicher Bonus:* Wählt eine der folgenden Möglichkeiten:
  - ...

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

  // Wenn sich Ereignisse überschneiden, folgt dem Aufbau unten, in zeitlicher Reihenfolge:
  //
  // *7. und 8. Runde:*
  // - ...
  //
  // *9. Runde:*
  // - Wiederholt die Ereignisse von Runde 6.
  //
  // *10. Runde:*
  // - Wiederholt die Ereignisse der Runden 7 und 8.

  == Zusätzliche Regeln

  - ...
]

// Entfernt die Zeichen //, wenn ihr eine Tabelle für die Stärke der Einheiten oder andere Werte braucht.
// Die erste Zelle jeder Zeile ist ihre Beschriftung.
//
// #game-table(
//   title: [... Titel ...],
//   columns: (17%, 1fr, 1fr),
//   header: ([], [Name Spalte 1], [Name Spalte 2]),
//   [Name Zeile 1], [:bronze: :silver: :golden: :azure:], [... weitere Inhalte ...],
//   [Name Zeile 2], [:bronze: :silver: :golden: :azure:], [... weitere Inhalte ...],
// )

// Entfernt die Zeichen // und benennt eure Karte in assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)
