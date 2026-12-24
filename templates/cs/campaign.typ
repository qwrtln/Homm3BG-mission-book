#import "/lib/book.typ": *

#set text(lang: "cs")

// Zkopírujte tento soubor do draft-scenarios/campaigns/ a nahraďte každé "..."
// Jak zaregistrovat Scénář: docs/scenarios.md. Co dělají příkazy: docs/typst.md.

// Řádek "campaign:" má jen první Scénář kampaně. Je to název,
// který v obsahu stojí nad Scénáři této kampaně.
#scenario(
  type: [Název kampaně],
  title: [1\. Název Scénáře],
  image: "images/title.png",
  campaign: [Název kampaně],
) <your-scenario>

#columns(2)[
  *Autor:* ...

  == Délka Scénáře

  ... Kol

  == Příprava Hráče

  *Frakce:* ...

  *Hrdina Frakce:* ...

  *Úvodní Suroviny:* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Úvodní Příjem:* A~:gold:, B~:building_materials:, C~:valuables:

  *Úvodní Jednotky:*
  - Hrstka :bronze: ...
  - Tlupa :silver: ...
  - :golden:
  - :azure:

  *Městské Budovy:* :bronze: Obydlí ...

  *Bonus:* Vyberte jednu z následujících možností:
  - ...

  == Příprava AI Hrdiny

  *Frakce:* ...

  *Nepřátelská Armáda:* ...

  *Balíček Nepřítele:* ...

  *Balíček Kouzel Nepřítele:* ...

  *Dovednosti Nepřítele:* ...

  *Speciální:* ...

  == Příprava Mapy

  Vezměte následující Dílky Mapy a uspořádejte je, jak je uvedeno ve Scénáři:

  *X × Startovní (I) Dílek Mapy*
  - ... další omezení ...

  *Y × Vzdálený (II--III) Dílek Mapy*

  *Z × Blízký (IV--V) Dílek Mapy*

  == Umístění Hrdinů

  ... popište, jak budou umístěni vaši a nepřátelští Hrdinové ...

  == Podmínky Vítězství

  ...

  == Podmínky Porážky

  ...

  == Časované Události

  // Pokud nemáte bohatý a nelineární příběh, zapište ho sem pod konkrétní Kola.
  // Jinak ho zapište na konec do části "Příběh" a odkažte na ni.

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

  Během tohoto Scénáře Kampaně "... Frakce ..." platí následující pravidla:
  - ...
]

#pagebreak()

// Poslední strana před příběhem používá "fill-page: false": její dva sloupce pak mají
// stejnou délku a nechají pod sebou místo na mapu.
//
// #columns(2, fill-page: false)[
//   ... váš obsah, který přetéká na druhou stranu ...
// ]

// Odstraňte značky // a pojmenujte svou mapu v assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)

#pagebreak()

#columns(2)[
  == Příběh

  ... sem vložte svůj poutavý příběh ...
]
