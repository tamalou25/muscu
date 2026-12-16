# Rappels de séance (agenda du téléphone)

**Date :** 16/12/2026 · **Pour :** Gary · **Base :** feuille de route (rappels, « hors champ » des specs records-objectifs et V4).

## Intention
Ne plus oublier une séance : les jours d'entraînement du programme arrivent dans l'agenda du téléphone, avec une alerte avant.

## Ce qui est fait
- Réglages, carte **Rappels de séance** (sous « Mon programme ») :
  - jours repris du programme (« Lundi, mercredi et vendredi ») ;
  - **Heure de la séance** (18:00 par défaut), gardée dans les préférences d'affichage `muscu.ui`, pas dans les données d'entraînement ;
  - bouton **Ajouter à mon agenda** : crée `rappels-muscu.ics`.
- Le fichier (`src/lib/rappels.js`, RFC 5545) : un seul événement « Séance de muscu » qui se répète chaque semaine (`RRULE:FREQ=WEEKLY;BYDAY=…`), durée = durée des séances du programme, alerte 15 min avant, lien vers l'appli.
  - Heures sans fuseau (« flottantes ») : 18:00 reste 18:00, été comme hiver.
  - Même identifiant à chaque fois, version croissante : un agenda qui le gère remplace l'ancien rappel. Par prudence, l'appli conseille de supprimer l'ancien avant d'en ajouter un nouveau.
- Livraison :
  - iPhone / iPad : menu de partage (depuis l'écran d'accueil, un téléchargement ne fait rien, et un .ics téléchargé ne s'ouvre pas dans Calendrier). Voie sûre indiquée : Mail → pièce jointe → « Tout ajouter ».
  - Ordinateur, Android : téléchargement du fichier.

## Approches envisagées
| Approche | Retenue ? | Pourquoi |
|---|---|---|
| Fichier .ics généré dans l'appli | ✅ | Aucun serveur, marche avec tous les agendas |
| Notifications push | ❌ | Demande un serveur (spec V2 : hors champ) |
| Abonnement webcal | ❌ | Demande un serveur qui sert le calendrier |
| Lien « Google Agenda » | ❌ | Ne sert qu'à Google Agenda |

## À vérifier sur iPhone
Le passage par le menu de partage n'a pas pu être testé sur un vrai iPhone (tests e2e : partage simulé). À confirmer après mise en ligne.

## Hors champ
- Jours de rappel différents des jours du programme, plusieurs heures selon le jour, notifications push.
