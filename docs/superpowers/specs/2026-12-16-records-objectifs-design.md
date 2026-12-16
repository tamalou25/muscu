# Records en direct, objectifs et plus d'énergie — design court

## Pourquoi
L'app calcule bien mais récompense peu sur le moment et ne donne pas de cap. On ajoute la récompense immédiate (record pendant la séance), un cap choisi (objectif poids × reps) et plus d'énergie visuelle sur Accueil et Progrès.

## Approches envisagées
| Approche | Pour | Contre | Choix |
|---|---|---|---|
| Record détecté à la validation de chaque série, calcul pur dérivé du brouillon | Rien de nouveau à stocker, testable | Recalcul à chaque rendu (négligeable) | **Retenue** |
| Drapeau `record` stocké sur chaque série du brouillon | Simple à lire | Donnée en plus, à garder cohérente si on annule une série | Écartée |
| Objectif « max estimé » (ex. 40 kg sur 1 rep) | Un seul nombre | Abstrait, pas ce qu'on fait à la salle | Écartée (choix de Gary : poids × reps) |

## Records en direct (Séance)
- Une série validée est un record si elle bat le record de l'historique **et** les séries déjà validées de la séance. En kg : max estimé (Epley, reps plafonnées à 15). Poids du corps : reps.
- Pas de record la première fois qu'on fait un exercice (pas d'historique).
- Au moment où ça arrive : vibration forte, toast « Nouveau record : {exo} ». La ligne de la meilleure série affiche « Nouveau record » en ambre.
- Le récap garde la liste des records.

## Objectifs (Progrès)
- Donnée : `objectifs: [{ id, exId, poids, reps, creeLe }]` dans `muscu.v2`, dans la sauvegarde (export/import validé). Poids du corps : `poids = 0`.
- Atteint quand une série enregistrée a `poids ≥ objectif.poids` et `reps ≥ objectif.reps`. Date d'atteinte = première séance qui le fait.
- Création refusée si déjà atteint (« Déjà réussi le … : vise plus haut »).
- Progression = meilleure valeur de l'historique / valeur de l'objectif (max estimé en kg, reps sinon), plafonnée sous 100 % tant que non atteint. Affiche la meilleure série.
- Date estimée : régression linéaire sur les séances des 8 dernières semaines hors semaine de récup (≥ 3 séances sur ≥ 7 jours). Pente ≤ 0 ou pas assez de points : pas de date. Moins de 7 jours : « tente-le ». Plus d'un an : « plus d'un an à ce rythme ».
- Widget « Mes objectifs » sur Progrès (inséré à sa place dans l'ordre, même pour un écran déjà personnalisé) : barres, estimation, objectifs atteints repliés. Feuille « Nouvel objectif » (exercice, poids, reps), toucher un objectif pour le modifier ou le supprimer (avec Annuler).
- Raccourci « Fixer un objectif » sur la fiche exercice.
- En séance : « Objectif atteint » (toast + vibration) quand une série le valide. Le récap liste les objectifs atteints.

## Plus d'énergie (Accueil, Progrès)
- Un seul geste fort par écran, avec le bleu de la marque : la carte « Séance du jour » (Accueil) et la carte de force (Progrès) passent en bleu plein, texte blanc, courbe blanche.
- Nouveaux jetons de couleur : surface bleue profonde pour ces cartes (`--heros-1`, `--heros-2`, `--sur-heros`), aussi en sombre (le bleu d'accent sombre est trop clair pour du texte blanc). Contrastes vérifiés par le test de thème.
- La série de semaines passe en ambre (pastille). Le reste ne bouge pas.

## Hors champ
Niveaux de force par muscle (V4, besoin du poids de corps), rappels, partage.
