#import "/lib/book.typ": *

#set text(lang: "pl")

// Skopiuj ten plik do draft-scenarios/campaigns/ i zastąp każde "..."
// Jak zarejestrować Scenariusz: docs/scenarios.md. Co robią polecenia: docs/typst.md.

// Tylko pierwszy Scenariusz kampanii ma linię "campaign:". To nazwa,
// która w spisie treści stoi nad Scenariuszami tej kampanii.
#scenario(
  type: [Nazwa kampanii],
  title: [1\. Nazwa Scenariusza],
  image: "images/title.png",
  campaign: [Nazwa kampanii],
) <your-scenario>

#columns(2)[
  *Autor:* ...

  == Długość Scenariusza

  ... Rund

  == Przygotowanie Graczy

  *Frakcja:* ...

  *Bohater Frakcji:* ...

  *Zasoby Początkowe:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Początkowy Przychód:* A~:gold:, B~:building_materials:, C~:valuables:

  *Jednostki Początkowe:*
  - „Garstka” :bronze: ...
  - „Grupa” :silver: ...
  - :golden:
  - :azure:

  *Budynki Początkowe:* :bronze: Siedlisko ...

  *Bonus:* Wybierz jedną z następujących opcji:
  - ...

  == Przygotowanie AI

  *Frakcja:* ...

  *Armia Wroga:* ...

  *Talia Wroga:* ...

  *Talia Zaklęć Wroga:* ...

  *Umiejętności Wroga:* ...

  *Specjalne:* ...

  == Przygotowanie Mapy

  Weź następujące Kafelki Mapy i ułóż je zgodnie z układem mapy Scenariusza:

  *X × Początkowy (I) Kafelek Mapy*
  - ... dodatkowe ograniczenia ...

  *Y × Daleki (II--III) Kafelek Mapy*

  *Z × Bliski (IV--V) Kafelek Mapy*

  == Ustawienie Bohaterów

  ... opisz, jak ustawić twoich i wrogich Bohaterów ...

  == Warunki Zwycięstwa

  ...

  == Warunki Przegranej

  ...

  == Wydarzenia Czasowe

  // Jeśli historia nie jest bogata i nieliniowa, zapisz ją tutaj, pod konkretnymi Rundami.
  // W przeciwnym razie zapisz ją na końcu w "Opowieści" i odwołaj się do niej.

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

  W trakcie tego Scenariusza kampanii „... Frakcja ...” obowiązują następujące zasady:
  - ...
]

#pagebreak()

// Ostatnia strona przed opowieścią używa "fill-page: false": jej dwie kolumny mają wtedy
// równą długość i zostawiają pod sobą miejsce na mapę.
//
// #columns(2, fill-page: false)[
//   ... twoja treść, która przechodzi na drugą stronę ...
// ]

// Usuń znaki // i nazwij mapę w assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)

#pagebreak()

#columns(2)[
  == Opowieść

  ... tu wpisz swoją wciągającą opowieść ...
]
