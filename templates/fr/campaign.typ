#import "/lib/book.typ": *

#set text(lang: "fr")

// Copiez ce fichier dans draft-scenarios/campaigns/ et remplacez chaque "..."
// Comment enregistrer le Scénario : docs/scenarios.md. Ce que font les commandes : docs/typst.md.

// Seul le premier Scénario d'une campagne a la ligne "campaign:". C'est le nom
// placé au-dessus des Scénarios de la campagne dans la table des matières.
#scenario(
  type: [Nom de la campagne],
  title: [1\. Nom du Scénario],
  image: "images/title.png",
  campaign: [Nom de la campagne],
) <your-scenario>

#columns(2)[
  *Auteur :* ...

  == Durée du Scénario

  ... manches

  == Préparation des Joueurs

  *Faction :* ...

  *Héros de Faction :* ...

  *Ressources de Départ :* X~:gold:, Y~:building_materials:, Z~:valuables:

  *Revenus de Départ :* A~:gold:, B~:building_materials:, C~:valuables:

  *Unités de Départ :*
  - «Quelques» :bronze: ...
  - «Groupe» de :silver: ...
  - :golden:
  - :azure:

  *Bâtiments de Départ :* Demeure :bronze: ...

  *Bonus :* Choisissez une des options suivantes :
  - ...

  == Préparation du Héros I.A.

  *Faction :* ...

  *Armée Ennemie :* ...

  *Deck Ennemi :* ...

  *Deck de Sorts Ennemi :* ...

  *Capacités Ennemies :* ...

  *Spécial :* ...

  == Préparation du Plateau

  Prenez les Tuiles suivantes et disposez-les comme indiqué sur le schéma du Scénario :

  *X × Tuile de Départ (I)*
  - ... contraintes supplémentaires ...

  *Y × Tuile Lointaine (II--III)*

  *Z × Tuile Proche (IV--V)*

  == Placement des Héros

  ... décrivez le placement de vos Héros et des Héros ennemis ...

  == Conditions de Victoire

  ...

  == Conditions de Défaite

  ...

  == Événements programmés

  // Sauf si votre histoire est riche et non linéaire, écrivez-la ici, sous des Manches précises.
  // Sinon, écrivez-la à la fin dans "L'Histoire" et renvoyez-y.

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

  Pendant ce Scénario de la Campagne «... Faction ...», les règles suivantes s'appliquent :
  - ...
]

#pagebreak()

// La dernière page avant l'histoire utilise "fill-page: false" : ses deux colonnes deviennent
// de même longueur et laissent de la place pour la carte en dessous.
//
// #columns(2, fill-page: false)[
//   ... votre contenu qui déborde sur la deuxième page ...
// ]

// Retirez les signes // et nommez votre carte dans assets/maps/.
//
// #v(3em)
// #map("your_map.png", width: 12.6cm)

#pagebreak()

#columns(2)[
  == L'Histoire

  ... placez ici votre histoire immersive ...
]
