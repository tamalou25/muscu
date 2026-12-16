# Muscu

Appli de musculation perso, en français : un programme qui se déroule séance après séance, avec une charge qui progresse toute seule.

En ligne : https://tamalou25.github.io/muscu/

## Fonctionnalités

- **Premier lancement** : questionnaire (matériel, jours par semaine, durée), puis un programme sur un cycle de 4 semaines. Séance test pour calibrer, max estimé (Epley), charge ajustée selon les « reps restantes ».
- **Séance** : séries kg × reps, chrono, minuteur de repos, records détectés en direct.
- **Repos (V3)** : prochain exercice, photos animées du mouvement, consignes qui défilent, bouton « Voir en vidéo » (recherche YouTube).
- **Progrès** : courbe du max estimé, année à la salle, volume par semaine, records, historique, objectifs poids × reps avec date estimée. Widgets à réordonner ou masquer.
- **Poids de corps** : pesée du jour depuis Progrès (une par jour, corrigeable), courbe avec moyenne sur 7 jours, rythme en kg par semaine, poids cible facultatif avec date estimée. La dernière pesée alimente les niveaux de force.
- **Niveaux de force (V4)** : silhouette colorée par muscle, 5 niveaux de Débutant à Élite (avec la dernière pesée, ou le poids de corps saisi dans Réglages).
- **Rappels de séance** : dans Réglages, « Ajouter à mon agenda » crée un rappel chaque semaine (fichier .ics) pour les jours du programme, avec alerte 15 min avant.
- **Exercices** : 161 exercices par muscle, filtrés selon ton matériel.
- Thème Auto / Clair / Sombre. Hors ligne après la 1re visite, installable sur l'écran d'accueil.
- Aucune donnée envoyée : tout reste dans le navigateur (`localStorage`). Export / import JSON dans Réglages.

## Stack

Svelte 5 + Vite, PWA avec vite-plugin-pwa (Workbox), tests Vitest et Playwright. Node 22.

## Lancer en local

```
npm ci
npm run dev                       # http://localhost:5173/muscu/
npm run build && npm run preview  # version de prod, http://localhost:4173/muscu/
```

## Tests

```
npm test                          # tests unitaires (Vitest, tests/unit)
npm run build && npm run e2e      # parcours complets dans Chromium (tests/e2e.cjs)
```

- Les e2e lancent eux-mêmes `vite preview` sur le port 4173 : il doit être libre.
- La 1re fois, installer le navigateur : `npx playwright install chromium`.
- Une seule étape : `ETAPES=seance npm run e2e` (liste des étapes : `ETAPES`, en haut de `tests/e2e.cjs`).

## Déploiement

GitHub Actions (`.github/workflows/pages.yml`) :

| Quand | Ce qui tourne |
|---|---|
| Chaque PR | `npm test`, `npm run build`, puis les e2e. Rien n'est mis en ligne. |
| Push sur `main` | Les mêmes étapes, puis publication sur GitHub Pages. Un test en échec bloque la mise en ligne. |

Fusionner sur `main` = mettre le site en ligne.

L'appli installée affiche « Nouvelle version disponible » quand une mise à jour est prête : « Recharger » l'applique.

## Crédits

- Photos d'exercices : [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domaine public), chargées depuis leur source.
- Silhouette : react-native-body-highlighter (MIT). Détails dans `public/licences.txt`.

Fiches de conception : `docs/superpowers/specs/`.
