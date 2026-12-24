#import "/lib/book.typ": *

#set text(lang: "pl")

// Skopiuj ten plik do draft-scenarios/coops/, clash/ lub alliances/ i zastąp każde "..."
// Jak zarejestrować Scenariusz: docs/scenarios.md. Co robią polecenia: docs/typst.md.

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

  *Dodatkowy Bonus:* Wybierz jedną z następujących opcji:
  - ...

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

  // Jeśli wydarzenia się nakładają, zapisz je jak niżej, w kolejności chronologicznej:
  //
  // *Rundy 7. i 8.:*
  // - ...
  //
  // *9. Runda:*
  // - Powtórz Wydarzenia Czasowe z 6. Rundy.
  //
  // *10. Runda:*
  // - Powtórz Wydarzenia Czasowe z 7. i 8. Rundy.

  == Dodatkowe Zasady

  - ...
]

// Usuń znaki //, jeśli potrzebujesz tabeli siły Jednostek lub innych wartości.
// Pierwsza komórka każdego wiersza to jego etykieta.
//
// #game-table(
//   title: [... tytuł ...],
//   columns: (17%, 1fr, 1fr),
//   header: ([], [Nazwa kolumny 1], [Nazwa kolumny 2]),
//   [Nazwa wiersza 1], [:bronze: :silver: :golden: :azure:], [... inne treści ...],
//   [Nazwa wiersza 2], [:bronze: :silver: :golden: :azure:], [... inne treści ...],
// )

// Usuń znaki // i nazwij mapę w assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)
