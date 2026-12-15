# Muscu V2 — Fiche de conception

**Date :** 15/12/2026 · **Pour :** Gary (usage perso, sur son téléphone) · **Base :** V1 en ligne sur https://tamalou25.github.io/muscu/

## 1. Intention

Gary veut une **vraie appli de muscu, belle et finie**, pas une bêta. Deux grandes demandes :

1. **Un design soigné** : le style B a été choisi sur les maquettes (clair, blanc cassé, bleu, Manrope). Maquettes : https://claude.ai/artifact/BGrMTNby3zCPwhcbNPnKop (artboard « B · Clair & bleu »).
2. **Un vrai générateur de programme sur plusieurs semaines** : il part de ce que Gary soulève, et la charge augmente au fil des séances, de façon intelligente.

Les questions de configuration (matériel, jours, durée) se posent **dans l'appli**, au premier lancement, et pas avant.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Premier lancement guidé, puis un programme qui se déroule tout seul semaine après semaine.
- La charge proposée progresse et s'adapte aux séances réelles.
- Les 4 écrans principaux et la séance ont le niveau de finition d'une appli du store : animations, états vides, retours tactiles, aucun texte brut ni écran cassé.
- L'historique V1 est conservé.

**Non-objectifs (V2)**
- Compte, synchronisation, réseau social, nutrition, IA, notifications push.
- Mode sombre.
- Conseils et vidéos pendant le repos : demandés **pour plus tard** (V3). L'emplacement est prévu dans le bandeau de repos, mais il reste vide en V2.

**Anti-objectifs (échec même si « ça marche »)**
- Proposer une charge dangereuse, par exemple un saut énorme d'une séance à l'autre.
- Perdre des séances : mise à jour, données corrompues ou rechargement de la page.
- Une appli lente ou qui « clignote » pendant une séance.

## 3. Contraintes

- PWA hébergée sur GitHub Pages (dépôt public `tamalou25/muscu`), utilisable hors ligne après la 1re visite, installable sur l'écran d'accueil.
- Données uniquement sur le téléphone (localStorage), avec export et import JSON.
- Photos d'exercices : liens vers free-exercise-db, jamais copiées dans le dépôt.
- Interface 100 % en français.
- Les poids saisis et proposés sont des **poids totaux** (somme des deux haltères, ou barre + disques), arrondis à **0,5 kg**. Aucun réglage de crans.
- Base de 161 exercices (V1) conservée, avec les mêmes ids.

## 4. Approches envisagées

| Approche | Retenue ? | Pourquoi |
|---|---|---|
| **Svelte 5 + Vite**, déploiement par GitHub Actions | ✅ **choix de Claude**, Gary a laissé le choix technique | Composants réutilisables, transitions natives, code lisible pour ~15 écrans |
| Garder le JS brut de la V1 | ❌ | Le programme, le questionnaire et les animations rendraient le code ingérable |
| Appli native via Capacitor | ❌ | Comptes développeur payants, aucun gain pour un seul utilisateur |

## 5. Parcours utilisateur

### 5.1 Premier lancement (questionnaire, 4 écrans + récap)
1. **Matériel** : mêmes cases que la V1, poids du corps toujours coché.
2. **Jours par semaine** : 2 à 6, puis le choix des jours (lun → dim). Le nombre de jours cochés doit être égal au nombre choisi.
3. **Durée max d'une séance** : 30 / 45 / 60 / 75 min. Elle fixe le nombre d'exercices : 30 → 3, 45 → 4, 60 → 5, 75 → 6.
4. **Récapitulatif du programme** : le découpage et la liste des exercices par jour, avec « Changer » sur chaque exercice. Bouton « Commencer ».

Si des séances V1 existent déjà, le questionnaire s'affiche quand même. Les exercices déjà faits ne passent pas par la séance test (voir 6.2).

### 5.2 Écrans (navigation en bas, 4 onglets)
| Onglet | Contenu |
|---|---|
| **Accueil** | Carte « Aujourd'hui » : nom de la séance, exercices et charges prévues, bouton « Commencer ». Position dans le cycle (« Semaine 3 sur 4 · Cycle 2 »). Semaine en cours (jours faits ✓, à venir, manqués). Sur un jour de repos : la prochaine séance et sa date. |
| **Exercices** | Bibliothèque par muscle (comme en V1, restylée), fiche d'exercice avec photos, consignes et courbe du max estimé. |
| **Progrès** | Courbe du max estimé par exercice, historique des séances, volume par semaine, records. |
| **Réglages** | Matériel, jours, durée, repos par défaut, refaire le programme, export / import, tout effacer. |

La **séance en cours** s'ouvre en plein écran, sans la barre d'onglets, comme sur la maquette B :
- en-tête : chrono de la séance, titre, progression en segments (un par exercice) ;
- carte de l'exercice actif : lignes de séries (kg total, reps, ✓), badge de tendance (« +2,5 kg », « −5 % »…) ;
- liste des exercices suivants ;
- bandeau de repos sombre en bas : anneau, temps, « +15 s », « Passer ».

Après le dernier ✓ d'un exercice, une feuille glisse du bas : **« Il te restait combien de reps ? »** avec 3 gros boutons : *0 (limite)*, *1–2*, *3 ou plus*. Fin de séance : écran récapitulatif (durée, volume, records battus, ce qui change à la prochaine séance).

## 6. Moteur de programme

### 6.1 Découpage selon le nombre de jours
| Jours | Séances (en boucle) | Muscles par séance (l'ordre donne la priorité) |
|---|---|---|
| 2 | Corps complet A / B | A : quadriceps, pectoraux, dos, épaules, ischios, abdos · B : ischios, dos, pectoraux, quadriceps, biceps, triceps |
| 3 | Poussée / Tirage / Jambes | P : pectoraux, pectoraux, épaules, triceps, épaules, abdos · T : dos, dos, biceps, lombaires, épaules (arrière), avant-bras · J : quadriceps, ischios, fessiers, quadriceps, mollets, abdos |
| 4 | Haut A / Bas A / Haut B / Bas B | Haut : pectoraux, dos, épaules, dos, biceps, triceps · Bas : quadriceps, ischios, fessiers, mollets, abdos, lombaires (A et B : exercices différents) |
| 5 | P / T / J / Haut / Bas | comme ci-dessus |
| 6 | P / T / J × 2 | 2e passage : exercices différents |

On garde les N premiers muscles de la liste, N étant fixé par la durée (5.1). Les exercices sont tirés parmi ceux faisables avec le matériel, sans doublon dans la séance. Ils restent **fixes pendant tout un cycle**, pour pouvoir mesurer la progression. Au début d'un nouveau cycle, on garde les mêmes exercices, sauf ceux marqués « à varier » (6.6).

### 6.2 Séance test (calibrage)
Elle s'applique à un exercice **sans aucun historique**. Les exercices déjà faits en V1 sont calibrés à partir de leurs séances (6.3).
- Le test **remplace les séries de cet exercice ce jour-là** : pas de séries de travail en plus. La séance compte comme une séance de semaine 1. *(choix de Claude)*
- L'exercice affiche le mode « Test » : 1re série à un poids que Gary choisit (« léger, tu dois faire 10 reps facilement »).
- Après chaque série validée, l'appli propose la suivante :
  - ≥ 13 reps : +20 % ;
  - 10 à 12 reps : +10 % ;
  - < 10 reps : fin du test.
- Le test compte au maximum 5 séries.
- Le max estimé de départ est la meilleure valeur d'Epley parmi les séries du test.
- Poids du corps : le test consiste à faire le maximum de reps propres sur 1 série.

### 6.3 Max estimé (1RM, formule d'Epley)
- Pour une série : `e1RM = poids × (1 + reps / 30)`. On ne la calcule que pour les séries de 1 à 15 reps.
- Le max estimé d'une séance est la meilleure série de la séance.
- **Dernière série « à fond »** *(choix de Claude)* : en semaines 1 à 3, la dernière série d'un exercice est une série « + » (par exemple « 10+ »). Gary fait autant de reps propres que possible. C'est elle qui fait monter le max estimé : sans elle, faire exactement les reps visées redonnerait toujours à peu près le même max, et le programme stagnerait.
- Le **max estimé courant** d'un exercice est la meilleure valeur de ses **3 dernières séances hors récup**. Une mauvaise séance isolée ne le fait donc pas chuter, et la semaine 4 ne compte jamais.
- Il est conservé dans l'historique pour tracer la courbe.

### 6.4 Cycle de 4 semaines
| Semaine | Séries × reps visées | Charge |
|---|---|---|
| 1 | 3 × 12 | 67 % du max estimé |
| 2 | 3 × 10 | 72 % |
| 3 | 4 × 8 | 77 % |
| 4 (récup) | 2 × 10 | 60 % |

- **Une « semaine » de programme = les N séances du découpage**, et non une semaine du calendrier. Une séance manquée décale le programme ; elle ne le saute pas. Le calendrier ne sert qu'à l'accueil (« aujourd'hui », jours manqués).
- **Reprise après une pause** de plus de 14 jours sans séance : la prochaine séance est à −10 %, et l'accueil l'explique.
- À la fin de la semaine 4, un nouveau cycle commence. Les charges sont recalculées sur les maxima à jour, donc elles sont plus lourdes si Gary a progressé.

### 6.5 Charge proposée et ajustement « reps restantes »
`charge = arrondi_0,5(max_estimé_courant × %semaine × facteur)` :

| Réponse « reps restantes » à la dernière séance de cet exercice | Facteur |
|---|---|
| 3 ou plus | 1,05 |
| 1–2 | 1,00 |
| 0 **et** reps visées atteintes | 1,00 |
| 0 **et** reps visées manquées | 0,95 |
| pas de réponse | 1,00 |

- **Garde-fou** : la charge proposée ne dépasse jamais de plus de 10 % la plus lourde charge réellement soulevée pour 8 reps ou plus sur cet exercice. S'il n'existe aucune série de 8 reps ou plus, la référence est la plus lourde charge soulevée sur l'exercice. Pour une variante sans historique, c'est celle de l'ancien exercice × 0,9. *(choix de Claude)*
- Gary peut toujours modifier le poids d'une série. Ce qu'il soulève réellement est enregistré, et c'est ça qui compte pour le max estimé.
- **Poids du corps et élastiques** (aucun kg, exercices dont le matériel est `corps` ou `elastique` seuls) : la progression se fait en reps. Pour la règle de stagnation, le « record » est le meilleur nombre de reps sur une série. *(choix de Claude)*
- Progression en reps : Reps visées = meilleur score du test ou de la dernière séance, +1 rep par série, en semaines 1 à 3. La semaine 4 est à −30 % de reps. Au-delà de 20 reps par série, l'exercice est marqué « à varier ». La variante plus dure est proposée **au cycle suivant** (6.6) et démarre par une séance test (max de reps). *(choix de Claude)*

### 6.6 Stagnation et variantes
- Si le max estimé d'un exercice ne dépasse pas son record pendant **3 séances de suite** (hors récup), l'exercice est marqué « à varier ».
- Au cycle suivant, l'appli propose **une variante** : même muscle, matériel compatible, non utilisé dans le programme. Gary accepte ou garde l'exercice.
- La variante démarre sans test : son max estimé de départ est celui de l'ancien exercice × 0,9.

### 6.7 Changer les réglages en cours de route *(choix de Claude)*
- Changer les jours, la durée ou le matériel, ou toucher « Refaire le programme » : après confirmation, le programme est régénéré et repart en **semaine 1 d'un nouveau cycle**.
- Les maxima estimés, les records et les marques « à varier » sont **toujours conservés**, et l'historique n'est jamais touché.
- Changer le repos par défaut n'affecte pas le programme.
- Exercices « deltoïdes arrière » (séance Tirage) : liste choisie à la main parmi les exercices épaules (oiseau, face pull…).

## 7. Données

- Nouvelle clé `muscu.v2` avec un numéro de version. Au premier lancement de la V2, **migration** de `muscu.v1` :
  - les séances sont reprises telles quelles ;
  - le matériel aussi ;
  - la clé v1 est gardée intacte en sauvegarde.
- Contenu : profil (matériel, jours, durée, repos), programme (découpage, exercices par séance, cycle, semaine, position), séances (avec `reps restantes` par exercice et le mode test), brouillon de la séance en cours, maxima estimés.
- L'import et l'export couvrent tout. L'import valide tout le contenu avant d'écrire : poids, reps, dates, clés de matériel, réglages.
- `navigator.storage.persist()` est demandé au lancement.

## 8. Design (style B)

| Élément | Valeur |
|---|---|
| Fond | #F4F4F1 |
| Cartes | #FFFFFF, rayon 24, ombre légère |
| Texte / texte secondaire | #15171C / #5B606B |
| Bordures | #DDDDD6 |
| Accent / accent doux | #1D4ED8 / #E6ECFD |
| Police | Manrope (400–800), embarquée dans l'appli (hors ligne) |
| Boutons ✓ | ronds 46 px ; série validée = noir plein |
| Bandeau de repos | fond #15171C, anneau bleu clair |

Finitions attendues :
- transitions entre écrans ;
- feuille « reps restantes » qui glisse du bas ;
- vibration courte au ✓, plus forte en fin de repos ;
- son de fin de repos qui marche sur iPhone ;
- états vides illustrés par des icônes au trait ;
- annulation possible (toast « Annuler ») après la suppression d'une série ou d'une séance ;
- message « Nouvelle version disponible → Recharger » quand l'appli est mise à jour ;
- clavier numérique pour les poids et les reps ;
- zones tactiles ≥ 44 px ;
- icônes SVG au trait, aucun emoji ;
- contraste du texte ≥ 4,5:1.

## 9. Technique

- **Svelte 5 + Vite** ; tests de la logique avec **Vitest** ; parcours complets avec **Playwright**.
- **vite-plugin-pwa** (Workbox) en mode « demander avant de mettre à jour ». Le cache est versionné à chaque build, ce qui supprime le problème de cache de la V1.
- Déploiement par **GitHub Actions** (build puis publication sur Pages) à chaque envoi sur `main`. ⚠️ Gary devra passer la source de Pages sur « GitHub Actions » dans Settings → Pages (1 clic).
- Le moteur de programme (sections 6.1 à 6.6) est en **fonctions pures** (sans interface), testées une par une.

## 10. Laissé au constructeur

- L'organisation exacte des fichiers et des composants.
- Le choix précis des icônes et des animations, dans l'esprit du style B.
- Les textes d'aide du questionnaire, courts et en tutoiement.
- La répartition des 161 exercices entre les séances A et B quand un muscle revient 2 fois.
