#import "/lib/book.typ": *

#set text(lang: "fr")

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

  == Règles Additionnelles

  - ...
]

// Nommez votre carte dans assets/maps/ et retirez les signes // :
// #map("your_map.png", width: 12.6cm)
