# Poids de corps : historique et courbe (Progrès)

**Date :** 16/12/2026 · **Pour :** Gary · **Base :** feuille de route (suivi du poids, pour une prise de masse ou une sèche).

## Intention
Voir si le poids de corps bouge dans le bon sens, sans se laisser tromper par les écarts d'un jour à l'autre.

## Avant
Un seul nombre, `profil.poidsCorps`, saisi dans Réglages (ou dans le widget « Niveaux de force »), sans date : aucun historique.

## Ce qui est fait
- Données (`muscu.v2`, toujours version 2, champs facultatifs) :
  - `pesees: [{ date (ISO), kg }]`, **une pesée par jour** (la nouvelle remplace celle du même jour) ;
  - `poidsCible: number | null` (30 à 250 kg).
  - `profil.poidsCorps` reste le poids courant : chaque pesée le met à jour, les niveaux de force n'ont pas changé.
  - Réglages et le widget « Niveaux de force » notent aussi la pesée du jour. Vider le champ dans Réglages ne touche pas à l'historique.
  - Export / import : pesées et cible incluses et vérifiées. Une ancienne sauvegarde s'ouvre avec un historique vide.
- Progrès, nouveau widget **Poids de corps** (après la courbe de force, masquable comme les autres) :
  - **Pesée du jour** : champ + « Noter » (« Corriger » si déjà pesé aujourd'hui), toast avec « Annuler » ;
  - chiffre principal = **moyenne sur 7 jours** (pesées des 7 derniers jours, jour même compris) et variation sur la période ;
  - **courbe** : pesées en points, moyenne en ligne, abscisse au fil des jours (les jours sans pesée ne déforment pas la courbe), amplitude d'au moins 2 kg pour ne pas grossir quelques centaines de grammes ; périodes 1 mois / 3 mois / Tout ; lecture au doigt ou au clavier ;
  - **poids cible** facultatif (feuille « Poids cible ») : ligne en pointillés, « Encore +x kg », date estimée au rythme actuel.
- Rythme = pente des pesées des 4 dernières semaines (au moins 4 pesées sur au moins 14 jours), en kg par semaine. Pas de date si la tendance s'éloigne de la cible, est stable (< 0,05 kg/sem.) ou demande plus de 2 ans. Cible « atteinte » à moins de 0,3 kg.
- Code : `src/lib/poids.js` (fonctions pures, testées), `CartePoids.svelte`, `CourbePoids.svelte`.

## Approches envisagées
| Approche | Retenue ? | Pourquoi |
|---|---|---|
| Moyenne glissante sur 7 jours | ✅ | Simple à expliquer, gomme l'eau et la digestion |
| Lissage exponentiel | ❌ | Plus dur à expliquer, gain faible |
| Plusieurs pesées par jour | ❌ | Une seule suffit pour une tendance ; corriger reste possible |
| Poids courant calculé à la volée depuis les pesées | ❌ | Toucherait tous les écrans et les anciennes sauvegardes ; `poidsCorps` tenu à jour suffit |

## Hors champ
- Supprimer une pesée ancienne (on peut corriger celle du jour, ou passer par export / import).
- Tour de taille, masse grasse, photos.
