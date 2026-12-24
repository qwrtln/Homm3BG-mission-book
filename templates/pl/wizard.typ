#import "/lib/book.typ": *

#set text(lang: "pl")

#scenario(
  type: [Tryb Kooperacyjny],
  title: [...],
  image: "images/title.png",
) <your-scenario>

#columns(2)[
  *Autor:* ...

  _... 1--2 dwa akapity wprowadzające w historię ..._

  == Długość Scenariusza

  ... Rund

  == Przygotowanie Graczy

  *Liczba Graczy:* ...

  *Zasoby Początkowe:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Początkowy Przychód:* A~:gold:, B~:building_materials:, C~:valuables:

  *Jednostki Początkowe:*
  - „Garstka” :bronze: ...
  - „Grupa” :silver: ...
  - :golden:
  - :azure:

  *Budynki Początkowe:* :bronze: Siedlisko ...

  *Pula Kafelków Mapy:* Każdy gracz losuje X [losowych] Bliskich/Dalekich (A--B) Kafelków Mapy ...

  == Przygotowanie Mapy

  Weź następujące Kafelki Mapy i ułóż je zgodnie z układem mapy Scenariusza:
  - W × Początkowy (I) Kafelek Mapy
  - X × Daleki (II--III) Kafelek Mapy
  - Y × Bliski (IV--V) Kafelek Mapy
  - Z × Centralny (VI--VII) Kafelek Mapy

  == Warunki Zwycięstwa

  ...

  == Warunki Przegranej

  ...

  == Wydarzenia Czasowe

  *2. Runda:*
  - ...
  - ...

  == Dodatkowe Zasady

  - ...
]

// Nazwij mapę w assets/maps/ i usuń znaki //:
// #map("your_map.png", width: 12.6cm)
