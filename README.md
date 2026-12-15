# Muscu

Appli de musculation perso : exercices par muscle (filtrés selon ton matériel), générateur de séance A/B/C, carnet poids × reps avec suggestion de progression.

- 100 % hors ligne après la première visite, installable sur le téléphone (« Ajouter à l'écran d'accueil »).
- Aucune donnée envoyée : tout reste dans le navigateur. Export / import JSON dans Réglages.
- Photos d'exercices : [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domaine public), chargées depuis leur source.

## Développement

```
npm test                       # tests unitaires (node --test)
python3 -m http.server 8000    # puis http://localhost:8000
```

## Mises à jour

Le service worker charge toujours la dernière version quand le réseau répond (délai max 3 s), sinon il sert la copie en cache. Si tu ajoutes un fichier JS, ajoute-le aussi dans `FICHIERS` (`sw.js`) : un test le vérifie.
