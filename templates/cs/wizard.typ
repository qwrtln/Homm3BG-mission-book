#import "/lib/book.typ": *

#set text(lang: "cs")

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

  == Dodatečná Pravidla

  - ...
]

// Pojmenujte svou mapu v assets/maps/ a odstraňte značky //:
// #map("your_map.png", width: 12.6cm)
