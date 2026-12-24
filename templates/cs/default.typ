#import "/lib/book.typ": *

#set text(lang: "cs")

// Zkopírujte tento soubor do draft-scenarios/coops/, clash/ nebo alliances/ a nahraďte každé "..."
// Jak zaregistrovat Scénář: docs/scenarios.md. Co dělají příkazy: docs/typst.md.

#scenario(
  type: [Kooperativní Scénář],
  title: [...],
  image: "images/title.png",
) <your-scenario>

#columns(2)[
  *Autor:* ...

  _... 1--2 dva odstavce, které uvedou příběh ..._

  == Délka Scénáře

  ... Kol

  == Příprava Hráče

  *Počet Hráčů:* ...

  *Úvodní Suroviny:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Úvodní Příjem:* A~:gold:, B~:building_materials:, C~:valuables:

  *Úvodní Jednotky:*
  - Hrstka :bronze: ...
  - Tlupa :silver: ...
  - :golden:
  - :azure:

  *Městské Budovy:* :bronze: Obydlí ...

  *Dílky Mapy na ruce:* Každý hráč si vezme X [náhodných] Blízkých/Vzdálených (A--B) Dílků Mapy ...

  *Dodatečný Bonus:* Vyberte jednu z následujících možností:
  - ...

  == Příprava Mapy

  Vezměte následující Dílky Mapy a uspořádejte je, jak je uvedeno ve Scénáři:
  - W × Startovní (I) Dílek Mapy
  - X × Vzdálený (II--III) Dílek Mapy
  - Y × Blízký (IV--V) Dílek Mapy
  - Z × Středový (VI--VII) Dílek Mapy

  == Podmínky Vítězství

  ...

  == Podmínky Porážky

  ...

  == Časované Události

  *2. Kolo:*
  - ...
  - ...

  // Pokud se události překrývají, zapište je podle vzoru níže, v chronologickém pořadí:
  //
  // *7. a 8. Kolo:*
  // - ...
  //
  // *9. Kolo:*
  // - Zopakujte Časované Události z 6. Kola.
  //
  // *10. Kolo:*
  // - Zopakujte Časované Události ze 7. a 8. Kola.

  == Dodatečná Pravidla

  - ...
]

// Pokud potřebujete tabulku se silou Jednotek nebo jinými hodnotami, odstraňte značky //.
// První buňka každého řádku je jeho popisek.
//
// #game-table(
//   title: [... název ...],
//   columns: (17%, 1fr, 1fr),
//   header: ([], [Název sloupce 1], [Název sloupce 2]),
//   [Název řádku 1], [:bronze: :silver: :golden: :azure:], [... další obsah ...],
//   [Název řádku 2], [:bronze: :silver: :golden: :azure:], [... další obsah ...],
// )

// Odstraňte značky // a pojmenujte svou mapu v assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)
