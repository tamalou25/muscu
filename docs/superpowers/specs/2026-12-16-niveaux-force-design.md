# V4 : niveaux de force par muscle — design court

## Quoi
Prévu « hors champ » de la refonte records/objectifs : « Niveaux de force par muscle (V4, besoin du poids de corps) ».

## Règles
- Poids de corps : `profil.poidsCorps` (kg, 30–250, ou null), saisi dans Réglages ou directement dans le widget. Validé à l'import, gardé quand on refait le programme.
- 5 niveaux : Débutant, Novice, Intermédiaire, Avancé, Élite. Seuils = entrée dans Novice → Élite.
- Exercices de référence par muscle (`src/lib/niveaux.js`) : barre et haltères en ratio max estimé ÷ poids de corps (haltères : un seul), poids du corps en reps d'affilée. Repères indicatifs, adulte, d'après les standards publics de force.
- Valeur d'un exercice = meilleure des 3 dernières séances hors semaine de récup. Niveau du muscle = meilleur exercice de référence fait.
- Sans poids de corps : seuls les exercices au poids du corps comptent.
- Pas de repère (machines, poulie, élastique, abdos, mollets, avant-bras) : « Pas encore classés ».

## Affichage (Progrès, widget « Niveaux de force », après « Mes objectifs »)
- Silhouette colorée par niveau, légende des 5 niveaux.
- Une ligne par muscle classé : niveau, échelle en 5 crans, exercice + valeur, palier suivant (« Avancé à 45 kg »). Toucher → fiche de l'exercice.

## Hors champ
Repères femme / par âge, machines, rappels, partage.
