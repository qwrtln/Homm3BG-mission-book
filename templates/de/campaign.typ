#import "/lib/book.typ": *

#set text(lang: "de")

// Kopiert diese Datei nach draft-scenarios/campaigns/ und ersetzt jedes "..."
// So wird das Szenario registriert: docs/scenarios.md. Was die Befehle tun: docs/typst.md.

// Nur das erste Szenario einer Kampagne hat die Zeile "campaign:". Das ist der Name,
// der im Inhaltsverzeichnis über den Szenarien der Kampagne steht.
#scenario(
  type: [Name der Kampagne],
  title: [1\. Name des Szenarios],
  image: "images/title.png",
  campaign: [Name der Kampagne],
) <your-scenario>

#columns(2)[
  *Autor:* ...

  == Szenariolänge

  ... Runden

  == Spielervorbereitung

  *Fraktion:* ...

  *Fraktionsheld:* ...

  *Startressourcen:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Starteinkommen:* A~:gold:, B~:building_materials:, C~:valuables:

  *Starteinheiten:*
  - Wenige :bronze: ...
  - Rudel :silver: ...
  - :golden:
  - :azure:

  *Startgebäude:* :bronze:-Behausung ...

  *Bonus:* Wählt eine der folgenden Möglichkeiten:
  - ...

  == Botvorbereitung

  *Fraktion:* ...

  *Gegnerische Armee:* ...

  *Gegnerisches Deck:* ...

  *Gegnerisches Zauberdeck:* ...

  *Gegnerische Fertigkeiten:* ...

  *Besonderes:* ...

  == Vorbereitung der Karte

  Nehmt die folgenden Gebiete und platziert sie wie in der Abbildung der Karte gezeigt:

  *X × Startgebiet (I)*
  - ... zusätzliche Bedingungen ...

  *Y × Fernes Gebiet (II--III)*

  *Z × Nahes Gebiet (IV--V)*

  == Platzierung der Helden

  ... beschreibt, wie eure und die gegnerischen Helden platziert werden ...

  == Sieg

  ...

  == Niederlage

  ...

  == Besondere Ereignisse

  // Wenn eure Geschichte nicht umfangreich und nicht linear ist, schreibt sie hier unter die jeweiligen Runden.
  // Sonst schreibt sie am Ende unter "Die Geschichte" und verweist darauf.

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

  Während dieses Szenarios der Kampagne „... Fraktion ...“ gelten folgende Regeln:
  - ...
]

#pagebreak()

// Die letzte Seite vor der Geschichte nutzt "fill-page: false": Ihre zwei Spalten werden gleich
// lang und lassen darunter Platz für die Karte.
//
// #columns(2, fill-page: false)[
//   ... euer Inhalt, der auf die zweite Seite überläuft ...
// ]

// Entfernt die Zeichen // und benennt eure Karte in assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)

#pagebreak()

#columns(2)[
  == Die Geschichte

  ... fügt hier eure packende Geschichte ein ...
]
