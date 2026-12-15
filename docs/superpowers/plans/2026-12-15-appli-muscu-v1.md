# Appli muscu V1 — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** page web installable (PWA), hors ligne et sans compte, avec des exercices classés par muscle et filtrés selon le matériel coché, un générateur de séance et l'enregistrement poids total × reps par série.

**Architecture :** HTML/CSS/JS sans framework ni étape de build, en modules ES. La logique pure (filtre, générateur, progression, stockage) est séparée de l'interface et testée avec `node --test`. Les données sont dans `localStorage`, avec export/import JSON. L'appli est hébergée sur GitHub Pages, dépôt public.

**Tech Stack :** JavaScript ES2022 (modules), Node 22 `node:test` pour les tests, Service Worker + Web App Manifest, Screen Wake Lock API.

**Spec :** fiche `Projets/En cours/Appli muscu.md` (sur le PC de Gary) + décisions du 15/12/2026, résumées ci-dessous.

## Global Constraints

- Interface 100 % en français.
- Aucun compte, aucun serveur, aucune requête réseau sauf les photos d'exercices.
- Photos : chargées en lien direct depuis free-exercise-db (`https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<id>/0.jpg`), jamais copiées dans le dépôt. Si l'image ne charge pas, on affiche le nom sans image.
- Matériel (clés exactes) : `corps`, `halteres`, `barre`, `banc`, `banc_incline`, `barre_traction`, `elastique`, `kettlebell`, `poulie`, `machine`.
- Muscles (clés exactes) : `pectoraux`, `dos`, `epaules`, `biceps`, `triceps`, `avant_bras`, `abdos`, `quadriceps`, `ischios`, `fessiers`, `mollets`, `lombaires`.
- Saisie : par série, **poids total soulevé (kg, pas de 0,5)** + **reps (entier ≥ 1)**. Pas de réglage de crans d'haltères. Poids 0 autorisé (poids du corps).
- Séances type A / B / C ; par défaut 3 séries de 8 à 12 reps.
- Progression : si toutes les séries de la dernière séance d'un exercice atteignent 12 reps → proposer +2,5 kg ; sinon, proposer le même poids.
- Écran gardé allumé pendant la séance (Wake Lock), minuteur de repos (90 s par défaut).
- Base : environ 90 exercices maison + 50 salle, en français.
- Hors V1 : compte, social, nutrition, IA.

## Review Focus

1. **Aucun matériel coché** → seuls les exercices `corps` s'affichent ; le générateur ne plante pas. → test Task 2.
2. **Muscle sans exercice compatible** avec le matériel coché → le générateur saute ce muscle sans boucle infinie ni `undefined`. → test Task 3.
3. **Saisie invalide** (vide, négatif, virgule « 22,5 ») → « 22,5 » accepté comme 22.5 ; vide ou négatif refusé. → test Task 4.
4. **Import d'un fichier JSON corrompu ou d'une autre appli** → refusé avec un message, sans écraser les données. → test Task 5.
5. **Exercice jamais fait** → la suggestion de progression renvoie `null`, et l'interface affiche « première fois ». → test Task 4.

---

## Structure des fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Coquille + 4 onglets : Exercices, Séance, Historique, Réglages |
| `styles.css` | Thème sombre, mobile d'abord |
| `manifest.webmanifest`, `icons/` | Installation PWA |
| `sw.js` | Cache hors ligne (cache-first sur les fichiers locaux) |
| `data/exercises.js` | `export const EXERCISES = [...]` |
| `src/catalog.js` | Filtres par muscle et matériel |
| `src/generator.js` | Générateur de séance |
| `src/progression.js` | Validation de saisie + suggestion de charge |
| `src/storage.js` | localStorage, export/import |
| `src/ui/*.js` | Un fichier par onglet + `app.js` (routage) |
| `tests/*.test.js` | Tests `node --test` |

---

### Task 1 : Squelette, données, PWA

**Files :** Create `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `data/exercises.js`, `package.json`, `tests/data.test.js`, `README.md`

**Interfaces :**
- Produces : `EXERCISES: Array<{id: string, nom: string, muscle: MuscleKey, secondaires: MuscleKey[], materiel: MaterielKey[], lieu: 'maison'|'salle', consignes: string[], image: string|null}>`. `materiel` est la liste de **tout** le matériel requis (ET logique). `image` est un id de free-exercise-db ou `null`.

- [ ] **Step 1 : test d'intégrité des données** — `tests/data.test.js` :
  - ids uniques ;
  - chaque `muscle` et chaque `secondaires[i]` appartient à la liste de muscles ; chaque `materiel[i]` appartient à la liste de matériel ;
  - `materiel.length >= 1` ;
  - au moins 85 exercices `maison` et 45 `salle` ;
  - au moins 3 exercices `materiel` = `['corps']` par muscle, sauf `avant_bras`.
- [ ] **Step 2 :** `npm test` (`node --test tests/`) → FAIL (module absent).
- [ ] **Step 3 :** écrire `data/exercises.js` (noms et consignes en français, 2 à 4 consignes courtes par exercice) ; reprendre les ids d'image de free-exercise-db quand l'exercice correspond.
- [ ] **Step 4 :** `npm test` → PASS.
- [ ] **Step 5 :** `index.html` (onglets vides), `manifest.webmanifest` (`display: standalone`, `lang: fr`, `start_url: "./"`), `sw.js` (précache de tous les fichiers locaux, version `muscu-v1`), icônes. Vérifier en local avec `npx serve .` + Playwright : la page charge sans erreur console.
- [ ] **Step 6 :** commit `feat: squelette PWA et base d'exercices`.

### Task 2 : Catalogue (filtres)

**Files :** Create `src/catalog.js`, `tests/catalog.test.js`

**Interfaces :**
- Produces : `isFaisable(ex, materielDispo: Set<MaterielKey>): boolean` (`corps` est toujours considéré comme disponible) ; `parMuscle(exs, muscle, materielDispo): Exercise[]` (trié par `nom`, `localeCompare('fr')`) ; `MUSCLES: {key, label}[]` ; `MATERIEL: {key, label}[]`.

- [ ] **Step 1 : tests**
  - `isFaisable({materiel:['corps']}, new Set())` → `true` (Review 1)
  - `isFaisable({materiel:['halteres','banc']}, new Set(['halteres']))` → `false`
  - `isFaisable({materiel:['halteres','banc']}, new Set(['halteres','banc']))` → `true`
  - `parMuscle(EXERCISES, 'pectoraux', new Set())` ne contient que des exercices `['corps']`
- [ ] **Step 2 :** lancer les tests → FAIL. **Step 3 :** implémenter. **Step 4 :** tests → PASS.
- [ ] **Step 5 :** commit `feat: filtres muscle/matériel`.

### Task 3 : Générateur de séance

**Files :** Create `src/generator.js`, `tests/generator.test.js`

**Interfaces :**
- Consumes : `parMuscle` (Task 2)
- Produces : `TEMPLATES = { A: ['pectoraux','epaules','triceps','abdos'], B: ['dos','biceps','lombaires','avant_bras'], C: ['quadriceps','ischios','fessiers','mollets'] }` ; `genererSeance(type: 'A'|'B'|'C', materielDispo: Set, rng = Math.random): {type, exercices: {exId: string, series: 3, repsMin: 8, repsMax: 12}[]}`. Deux exercices pour le 1er muscle du modèle, un pour chacun des autres, sans doublon.

- [ ] **Step 1 : tests** (rng fixe `() => 0`)
  - `genererSeance('A', new Set(['halteres','banc'])).exercices.length === 5`
  - pas de doublon d'`exId`
  - chaque exercice est faisable avec le matériel donné
  - un muscle sans aucun exercice compatible (filtrer un tableau d'exercices sans `avant_bras`) → ce muscle est ignoré, pas d'exception ni d'`undefined` (Review 2)
- [ ] **Steps 2-4 :** FAIL → implémenter → PASS.
- [ ] **Step 5 :** commit `feat: générateur de séance A/B/C`.

### Task 4 : Saisie et progression

**Files :** Create `src/progression.js`, `tests/progression.test.js`

**Interfaces :**
- Produces : `parsePoids(str): number|null` (accepte la virgule, arrondi à 0,5, refuse vide/négatif/NaN → `null`) ; `parseReps(str): number|null` (entier ≥ 1) ; `suggestion(historique: Seance[], exId): {poids: number, raison: 'progression'|'maintien'}|null`.
- `Seance = {id: string, date: string /* ISO */, type: 'A'|'B'|'C'|'libre', exercices: {exId, series: {poids: number, reps: number}[]}[]}`

- [ ] **Step 1 : tests** (Review 3 et 5)
  - `parsePoids('22,5') === 22.5`, `parsePoids('0') === 0`, `parsePoids('') === null`, `parsePoids('-5') === null`, `parsePoids('abc') === null`
  - `parseReps('10') === 10`, `parseReps('0') === null`, `parseReps('8.5') === null`
  - `suggestion([], 'x') === null`
  - dernière séance 3 × 12 à 20 kg → `{poids: 22.5, raison: 'progression'}`
  - dernière séance 12/12/10 à 20 kg → `{poids: 20, raison: 'maintien'}`
  - seule la **plus récente** séance contenant `exId` compte (par `date`)
- [ ] **Steps 2-4 :** FAIL → implémenter → PASS.
- [ ] **Step 5 :** commit `feat: saisie poids/reps et progression`.

### Task 5 : Stockage, export et import

**Files :** Create `src/storage.js`, `tests/storage.test.js`

**Interfaces :**
- Produces : `creerStore(backend = globalThis.localStorage)` qui renvoie `{getMateriel(): MaterielKey[], setMateriel(arr), getSeances(): Seance[], ajouterSeance(s), supprimerSeance(id), exporter(): string, importer(json: string): {ok: true}|{ok: false, erreur: string}}`. Clé unique `muscu.v1`, au format `{version: 1, materiel, seances}`.

- [ ] **Step 1 : tests** (backend = faux objet `{getItem, setItem}` en mémoire)
  - store vide → `getMateriel()` vaut `[]` et `getSeances()` vaut `[]`
  - aller-retour `exporter()` → `importer()` sur un store neuf : données identiques
  - `importer('pas du json')` → `ok: false`, et les données existantes ne changent pas (Review 4)
  - `importer('{"foo":1}')` → `ok: false` (version absente)
- [ ] **Steps 2-4 :** FAIL → implémenter → PASS.
- [ ] **Step 5 :** commit `feat: stockage local + export/import`.

### Task 6 : Interface

**Files :** Create `src/ui/app.js`, `src/ui/exercices.js`, `src/ui/seance.js`, `src/ui/historique.js`, `src/ui/reglages.js` ; Modify `index.html`, `styles.css`

**Interfaces :** consomme tout ce qui précède.

Comportements attendus :
- **Premier lancement** (aucun matériel enregistré) → ouverture directe de Réglages : « Quel matériel as-tu ? » avec des cases à cocher. `corps` est coché et grisé.
- **Exercices** : grille de muscles → liste filtrée → fiche (photo, consignes, muscles secondaires, mon dernier poids × reps).
- **Séance** : boutons A / B / C / Libre → liste d'exercices avec la suggestion de charge. Pour chaque série : champs poids et reps, puis ✓ qui lance le minuteur de repos (90 s, vibration à la fin si possible). Bouton « + série » et bouton « Changer » (autre exercice du même muscle). Wake Lock actif tant que la séance est ouverte. « Terminer » enregistre la séance.
- **Historique** : séances par date, puis le détail ; courbe du poids max par exercice (SVG simple).
- **Réglages** : matériel, durée du repos, Exporter (téléchargement `.json`), Importer (fichier), Tout effacer (avec confirmation).

- [ ] **Step 1 :** implémenter les onglets.
- [ ] **Step 2 :** test E2E Playwright (`tests/e2e.mjs`, hors `npm test`) sur un viewport 390×844 : premier lancement → cocher haltères → séance A → saisir `20` / `12` sur 3 séries → Terminer → l'historique affiche 1 séance → relancer une séance A : suggestion 22,5 kg. Aucune erreur console.
- [ ] **Step 3 :** hors ligne : avec Playwright `context.setOffline(true)` après le 1er chargement, recharger → l'appli s'affiche.
- [ ] **Step 4 :** commit `feat: interface 4 onglets`.

### Task 7 : Publication GitHub Pages

- [ ] **Step 1 :** Gary crée le dépôt public `muscu` (formulaire). Pousser `main`.
- [ ] **Step 2 :** activer Pages (branche `main`, racine) dans Settings → Pages.
- [ ] **Step 3 :** ouvrir l'URL sur le téléphone → « Ajouter à l'écran d'accueil » → tester une séance en mode avion.
