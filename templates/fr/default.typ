#import "/lib/book.typ": *

#set text(lang: "fr")

// Copiez ce fichier dans draft-scenarios/coops/, clash/ ou alliances/ et remplacez chaque "..."
// Comment enregistrer le Scénario : docs/scenarios.md. Ce que font les commandes : docs/typst.md.

#scenario(
  type: [Scénario Coopératif],
  title: [...],
  image: "images/title.png",
) <your-scenario>

#columns(2)[
  *Auteur :* ...

  _... 1--2 deux paragraphes pour planter le décor ..._

  == Durée du Scénario

  ... manches

  == Préparation des Joueurs

  *Nombre de Joueurs :* ...

  *Ressources de Départ :* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Revenus de Départ :* A~:gold:, B~:building_materials:, C~:valuables:

  *Unités de Départ :*
  - «Quelques» :bronze: ...
  - «Groupe» de :silver: ...
  - :golden:
  - :azure:

  *Bâtiments de Départ :* Demeure :bronze: ...

  *Réserve de Tuiles :* Chaque Joueur prend X Tuiles Proches/Lointaines (A--B) [au hasard] ...

  *Bonus Additionnel :* Choisissez une des options suivantes :
  - ...

  == Préparation du Plateau

  Prenez les Tuiles suivantes et disposez-les comme indiqué sur le schéma du Scénario :
  - W × Tuile de Départ (I)
  - X × Tuile Lointaine (II--III)
  - Y × Tuile Proche (IV--V)
  - Z × Tuile Centrale (VI--VII)

  == Conditions de Victoire

  ...

  == Conditions de Défaite

  ...

  == Événements programmés

  *Manche 2:*
  - ...
  - ...

  // Si des événements se chevauchent, suivez la structure ci-dessous, dans l'ordre chronologique :
  //
  // *Manches 7 et 8:*
  // - ...
  //
  // *Manche 9:*
  // - Répétez les événements de la Manche 6.
  //
  // *Manche 10:*
  // - Répétez les événements des Manches 7 et 8.

  == Règles Additionnelles

  - ...
]

// Retirez les signes // s'il vous faut un tableau pour la force des Unités ou d'autres valeurs.
// La première cellule de chaque ligne est son intitulé.
//
// #game-table(
//   title: [... titre ...],
//   columns: (17%, 1fr, 1fr),
//   header: ([], [Nom de la colonne 1], [Nom de la colonne 2]),
//   [Nom de la ligne 1], [:bronze: :silver: :golden: :azure:], [... autres éléments ...],
//   [Nom de la ligne 2], [:bronze: :silver: :golden: :azure:], [... autres éléments ...],
// )

// Retirez les signes // et nommez votre carte dans assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)
