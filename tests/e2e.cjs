// Parcours complets dans un navigateur : npm run build && node tests/e2e.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert/strict');

const RACINE = path.join(__dirname, '..');
const URL_APP = 'http://localhost:4173/muscu/';
const ETAPES = (process.env.ETAPES || 'questionnaire,seance,repos-sans-photo,ecrans,objectifs,poids,migration,affichage,rappels').split(',');

async function nouveauContexte(browser, options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) erreurs.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  return { ctx, page, erreurs };
}

async function questionnaire(page) {
  await page.goto(URL_APP);
  await page.getByRole('heading', { name: 'Quel matériel as-tu ?' }).waitFor();
  await page.getByRole('checkbox', { name: 'Haltères' }).check();
  await page.getByRole('checkbox', { name: 'Banc plat' }).check();
  await page.getByRole('button', { name: 'Suivant' }).click();
  await page.getByRole('heading', { name: /Combien de jours/ }).waitFor();
  await page.getByRole('radio', { name: '3 jours' }).check();
  for (const j of ['Lundi', 'Mercredi', 'Vendredi']) await page.getByRole('checkbox', { name: j }).check();
  await page.getByRole('button', { name: 'Suivant' }).click();
  await page.getByRole('heading', { name: /Combien de temps/ }).waitFor();
  await page.getByRole('radio', { name: '45 min' }).check();
  await page.getByRole('button', { name: 'Suivant' }).click();
  await page.getByRole('heading', { name: 'Ton programme' }).waitFor();
  assert.equal(await page.locator('[data-seance="P"] [data-exercice]').count(), 4);
  assert.match(await page.locator('[data-seance="P"]').innerText(), /Poussée/);
  await page.getByRole('button', { name: 'Commencer' }).click();
  await page.locator('[data-ecran="accueil"]').waitFor();
}

async function serie(page, poids, reps) {
  const ligne = page.locator('.carte-active .serie:not([data-fait="true"])').first();
  if (poids !== null) await ligne.locator('input.poids').fill(String(poids));
  await ligne.locator('input.reps').fill(String(reps));
  await ligne.locator('button.valider').click();
}

async function passerRepos(page) {
  const b = page.getByRole('button', { name: 'Passer' });
  // Le bandeau peut être en train de disparaître (animation) : le clic est alors inutile.
  if (await b.isVisible().catch(() => false)) await b.click({ timeout: 3000 }).catch(() => {});
}

const scenarios = {
  async seance(browser) {
    const { page, erreurs } = await nouveauContexte(browser);
    await questionnaire(page);
    await page.getByRole('button', { name: /Commencer la séance/ }).click();
    await page.locator('[data-ecran="seance"]').waitFor();
    assert.equal(await page.locator('[data-ex]').count(), 4);

    // Exercice 1 : séance test (montée en charge)
    await page.locator('.carte-active').getByText('Séance test').waitFor();
    await serie(page, 10, 15);
    // Pendant le repos : prochaine série, conseil de l'exercice, recherche vidéo ; repli gardé
    const bandeau = page.getByRole('timer');
    const nom = await page.locator('.carte-active h2').innerText();
    await bandeau.getByText('Ensuite · Séance test, série 2').waitFor();
    assert.equal(await bandeau.locator('strong').innerText(), nom);
    assert.ok((await bandeau.locator('.texte-conseil').innerText()).length > 3, 'un conseil est affiché');
    const lien = await bandeau.getByRole('link', { name: 'Voir en vidéo' }).getAttribute('href');
    assert.equal(lien, `https://www.youtube.com/results?search_query=${encodeURIComponent(nom + ' technique')}`);
    await bandeau.getByRole('button', { name: 'Masquer les conseils' }).click();
    await bandeau.locator('.conseils').waitFor({ state: 'detached' });
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('muscu.ui'))).conseilsRepos, false);
    await bandeau.getByRole('button', { name: 'Afficher les conseils' }).click();
    await bandeau.locator('.conseils').waitFor();
    await passerRepos(page);
    assert.equal(await page.locator('.carte-active .serie:not([data-fait="true"]) input.poids').first().inputValue(), '12');
    await serie(page, null, 12);
    await passerRepos(page);
    assert.equal(await page.locator('.carte-active .serie:not([data-fait="true"]) input.poids').first().inputValue(), '13');

    // Rechargement en pleine séance : rien n'est perdu
    await page.reload();
    await page.locator('[data-ecran="seance"]').waitFor();
    assert.equal(await page.locator('.carte-active .serie[data-fait="true"]').count(), 2);

    await serie(page, null, 8); // < 10 reps : fin du test
    await passerRepos(page);
    assert.equal(await page.getByRole('dialog').count(), 0, 'pas de question « reps restantes » en test');

    // Exercices suivants : une série sous 10 reps termine le test
    for (let i = 1; i < 4; i++) {
      const titre = await page.locator('.carte-active h2').innerText();
      const sansKg = (await page.locator('.carte-active input.poids').count()) === 0;
      await serie(page, sansKg ? null : 8, sansKg ? 15 : 9);
      await passerRepos(page);
      assert.notEqual(await page.locator('.carte-active h2').innerText().catch(() => ''), titre);
    }

    await page.getByRole('button', { name: 'Terminer la séance' }).click();
    await page.locator('[data-ecran="recap"]').waitFor();
    await page.getByRole('button', { name: "Retour à l'accueil" }).click();
    await page.locator('[data-ecran="accueil"]').getByText('Tirage').first().waitFor();
    assert.deepEqual(erreurs, []);
  },


  async 'repos-sans-photo'(browser) {
    // Exercice sans photo : la tuile vidéo remplace la photo dans le bandeau de repos
    const { page, erreurs } = await nouveauContexte(browser);
    await questionnaire(page);
    await page.getByRole('button', { name: /Commencer la séance/ }).click();
    await page.locator('[data-ecran="seance"] .carte-active').waitFor();
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('muscu.v2'));
      // 1er exercice au poids du corps (test en une série), puis l'exercice sans photo
      d.brouillon.exercices[0].exId = 'pompes';
      d.brouillon.exercices[1].exId = 'pompes-archer';
      localStorage.setItem('muscu.v2', JSON.stringify(d));
    });
    await page.reload();
    await page.locator('.carte-active').getByText('Pompes', { exact: true }).waitFor();
    await serie(page, null, 12);
    const bandeau = page.getByRole('timer');
    await bandeau.locator('.tuile-video').waitFor();
    assert.equal(await bandeau.locator('[data-photo-animee]').count(), 0);
    assert.equal(await bandeau.getByRole('link', { name: 'Voir en vidéo' }).count(), 1, 'un seul lien vidéo');
    assert.equal(await bandeau.getByRole('link', { name: 'Voir en vidéo' }).getAttribute('href'),
      `https://www.youtube.com/results?search_query=${encodeURIComponent('Pompes archer technique')}`);
    assert.deepEqual(erreurs, []);
  },

  async ecrans(browser) {
    const { ctx, page, erreurs } = await nouveauContexte(browser);
    await questionnaire(page);
    // Semaine 1 faite (2 séances par exercice) → semaine 2
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('muscu.v2'));
      const jour = (n) => new Date(Date.now() - n * 86400000).toISOString();
      d.programme.seances.forEach((s, k) => {
        for (const [n, poids] of [[12 - k, 20], [5 - k, 22]]) {
          d.seances.push({ id: 's' + k + n, date: jour(n), type: s.cle, programme: { cycle: 1, semaine: 1 },
            exercices: s.exercices.map((exId) => ({ exId, test: false, rir: 1, series: [{ poids, reps: 12 }, { poids, reps: 12 }, { poids, reps: 12 }] })) });
        }
      });
      d.programme.semaine = 2; d.programme.index = 0;
      localStorage.setItem('muscu.v2', JSON.stringify(d));
    });
    await page.reload();
    const accueil = page.locator('[data-ecran="accueil"]');
    await accueil.getByText('Semaine 2 sur 4', { exact: false }).first().waitFor();
    assert.match(await accueil.innerText(), /3 × 10\+? · \d+(,5)? kg/);
    assert.equal(await accueil.getByText('Séance test').count(), 0);

    // Exercices : muscles → liste → fiche avec courbe
    await page.getByRole('link', { name: 'Exercices' }).click();
    await page.locator('[data-ecran="exercices"]').waitFor();
    await page.getByRole('link', { name: /Pectoraux/ }).click();
    await page.locator('[data-ecran="exercices"] [data-exercice]').first().waitFor();

    // Progrès : volume, records → fiche avec courbe
    await page.getByRole('link', { name: 'Progrès' }).click();
    const progres = page.locator('[data-ecran="progres"]');
    await progres.locator('svg.barres').waitFor();
    await progres.locator('[data-record]').first().click();
    await page.locator('[data-ecran="fiche"] svg.courbe').waitFor();

    // Historique : suppression puis « Annuler »
    await page.getByRole('link', { name: 'Progrès' }).click();
    await progres.locator('[data-historique]').first().waitFor();
    const avant = await progres.locator('[data-historique]').count();
    await progres.locator('[data-historique]').first().click();
    await page.locator('[data-ecran="detail"]').waitFor();
    await page.getByRole('button', { name: 'Supprimer la séance' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
    await page.getByRole('button', { name: 'Annuler' }).click();
    await progres.waitFor();
    await page.waitForTimeout(200);
    assert.equal(await progres.locator('[data-historique]').count(), avant);

    // Réglages : export puis import du même fichier
    await page.getByRole('link', { name: 'Réglages' }).click();
    await page.locator('[data-ecran="reglages"]').waitFor();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Exporter/ }).click()]);
    const fichier = path.join(require('os').tmpdir(), 'muscu-export.json');
    await dl.saveAs(fichier);
    await page.locator('input[type="file"]').setInputFiles(fichier);
    await page.getByRole('dialog').getByRole('button', { name: 'Importer' }).click();
    await page.getByText('Import réussi').waitFor();
    assert.equal(await page.locator('input[type="file"]').inputValue(), '');
    await ctx.close();
    assert.deepEqual(erreurs, []);
  },

  async objectifs(browser) {
    const { ctx, page, erreurs } = await nouveauContexte(browser);
    await questionnaire(page);
    // Historique : chaque exercice fait 2 fois, 22 kg × 12 au mieux (12 reps au poids du corps)
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('muscu.v2'));
      const jour = (n) => new Date(Date.now() - n * 86400000).toISOString();
      d.programme.seances.forEach((s, k) => {
        for (const [n, poids] of [[12 - k, 20], [5 - k, 22]]) {
          d.seances.push({ id: 'o' + k + n, date: jour(n), type: s.cle, programme: { cycle: 1, semaine: 1 },
            exercices: s.exercices.map((exId) => ({ exId, test: false, rir: 1, series: [{ poids, reps: 12 }, { poids, reps: 12 }] })) });
        }
      });
      d.programme.semaine = 2; d.programme.index = 0;
      localStorage.setItem('muscu.v2', JSON.stringify(d));
    });
    await page.reload();

    // Progrès : un objectif déjà réussi est refusé, puis on fixe 24 kg × 10 (ou 14 reps)
    await page.getByRole('link', { name: 'Progrès' }).click();
    const carte = page.locator('[data-objectifs]');
    await carte.getByRole('button', { name: 'Fixer un objectif' }).click();
    const feuille = page.locator('[data-feuille-objectif]');
    await feuille.waitFor();
    const sansKg = (await feuille.locator('input.o-poids').count()) === 0;
    if (!sansKg) await feuille.locator('input.o-poids').fill('20');
    await feuille.locator('input.o-reps').fill('12');
    await feuille.getByRole('alert').getByText(/Déjà réussi/).waitFor();
    await page.getByRole('button', { name: 'Enregistrer l’objectif' }).click();
    assert.equal(await feuille.isVisible(), true, 'objectif déjà réussi : la feuille reste ouverte');
    if (!sansKg) await feuille.locator('input.o-poids').fill('24');
    await feuille.locator('input.o-reps').fill(sansKg ? '14' : '10');
    await page.getByRole('button', { name: 'Enregistrer l’objectif' }).click();
    await carte.locator('[data-objectif]').waitFor();
    assert.match(await carte.locator('[data-objectif]').innerText(), sansKg ? /14 reps/ : /24 kg × 10/);

    // Séance : la première série bat le record et atteint l'objectif, tout de suite
    await page.getByRole('link', { name: 'Accueil' }).click();
    await page.getByRole('button', { name: /Commencer la séance/ }).click();
    await page.locator('[data-ecran="seance"]').waitFor();
    await serie(page, sansKg ? null : 24, sansKg ? 14 : 12);
    await page.locator('.carte-active [data-record-direct]').waitFor();
    await page.locator('.toast', { hasText: /^Nouveau record : / }).waitFor();
    await page.locator('.toast', { hasText: /^Objectif atteint : / }).waitFor();
    // Annuler la série retire le record
    await page.locator('.carte-active button.valider').first().click();
    assert.equal(await page.locator('.carte-active [data-record-direct]').count(), 0);
    await serie(page, sansKg ? null : 24, sansKg ? 14 : 12);
    await passerRepos(page);

    // Récap : l'objectif atteint est listé ; Progrès le range dans « atteints »
    await page.getByRole('button', { name: 'Terminer la séance' }).click();
    await page.getByRole('button', { name: 'Terminer et enregistrer' }).click();
    await page.locator('[data-recap-objectifs]').waitFor();
    await page.getByRole('button', { name: "Retour à l'accueil" }).click();
    await page.getByRole('link', { name: 'Progrès' }).click();
    await carte.getByRole('button', { name: /1 atteint/ }).waitFor();
    await ctx.close();
    assert.deepEqual(erreurs, []);
  },

  async poids(browser) {
    const { ctx, page, erreurs } = await nouveauContexte(browser);
    await questionnaire(page);
    const donnees = () => page.evaluate(() => JSON.parse(localStorage.getItem('muscu.v2')));
    // Une séance faite, pour ouvrir Progrès (valeurs fictives)
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('muscu.v2'));
      const s = d.programme.seances[0];
      d.seances.push({ id: 'p1', date: new Date(Date.now() - 86400000).toISOString(), type: s.cle, programme: { cycle: 1, semaine: 1 },
        exercices: s.exercices.map((exId) => ({ exId, test: false, rir: 1, series: [{ poids: 20, reps: 10 }] })) });
      localStorage.setItem('muscu.v2', JSON.stringify(d));
    });
    await page.reload();
    await page.getByRole('link', { name: 'Progrès' }).click();
    const carte = page.locator('[data-poids]');
    await carte.getByText(/Note ton poids quelques fois par semaine/).waitFor();

    // Valeur hors bornes refusée, puis 1re pesée : elle sert aussi aux niveaux de force
    await carte.getByLabel('Pesée du jour').fill('12');
    await carte.getByRole('button', { name: 'Noter' }).click();
    await page.locator('.toast', { hasText: 'Entre un poids entre 30 et 250 kg' }).waitFor();
    await carte.getByLabel('Pesée du jour').fill('71,4');
    await carte.getByRole('button', { name: 'Noter' }).click();
    await page.locator('.toast', { hasText: 'Pesée notée' }).waitFor();
    assert.equal(await carte.locator('[data-poids-actuel]').innerText(), '71,4kg');
    await carte.getByText('La courbe apparaît à ta 2e pesée, un autre jour.').waitFor();
    await page.locator('[data-niveaux]').getByText('pour 71,4 kg').waitFor();
    let d = await donnees();
    assert.equal(d.pesees.length, 1);
    assert.equal(d.profil.poidsCorps, 71.4);

    // Même jour : la pesée est corrigée, pas doublée ; « Annuler » revient en arrière
    await carte.getByLabel(/Pesée du jour : 71,4 kg/).fill('71,8');
    await carte.getByRole('button', { name: 'Corriger' }).click();
    const toastCorrige = page.locator('.toast', { hasText: 'Pesée du jour corrigée' });
    await toastCorrige.waitFor();
    d = await donnees();
    assert.deepEqual([d.pesees.length, d.pesees[0].kg, d.profil.poidsCorps], [1, 71.8, 71.8]);
    await toastCorrige.getByRole('button', { name: 'Annuler' }).click();
    await page.locator('[data-niveaux]').getByText('pour 71,4 kg').waitFor();
    d = await donnees();
    assert.deepEqual([d.pesees.length, d.pesees[0].kg, d.profil.poidsCorps], [1, 71.4, 71.4]);

    // Trois semaines de pesées : courbe, moyenne sur 7 jours, lecture au clavier
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('muscu.v2'));
      for (let n = 21; n >= 1; n--) d.pesees.push({ date: new Date(Date.now() - n * 86400000).toISOString(), kg: 70 + (21 - n) * 0.05 });
      d.pesees.sort((a, b) => a.date.localeCompare(b.date));
      localStorage.setItem('muscu.v2', JSON.stringify(d));
    });
    await page.reload();
    await carte.locator('svg.courbe-poids').waitFor();
    assert.match(await carte.innerText(), /Moyenne sur 7 jours, \+\d+(,\d)? kg en 3 semaines/);
    assert.equal(await carte.locator('svg.courbe-poids circle.pesee').count(), 22);
    await carte.getByRole('button', { name: '1 mois' }).click();
    await carte.locator('svg.courbe-poids').locator('..').focus();
    await page.keyboard.press('ArrowLeft');
    await carte.locator('svg.courbe-poids ~ .bulle').getByText(/moy\./).waitFor();

    // Poids cible : écart, ligne en pointillés, date estimée ; puis retrait avec « Annuler »
    await carte.getByRole('button', { name: 'Fixer le poids cible' }).click();
    const feuille = page.locator('[data-feuille-cible]');
    await feuille.getByLabel('Le poids que tu vises').fill('73');
    await feuille.getByRole('button', { name: 'Enregistrer' }).click();
    const bloc = carte.locator('[data-cible]');
    await bloc.getByText(/^Encore \+\d+(,\d)? kg$/).waitFor();
    assert.match(await bloc.innerText(), /Cible 73 kg\. Vers \S+ \d{4} à ce rythme \(\+0,\d\u00a0kg\/sem\.\)/);
    await carte.locator('[data-ligne-cible]').waitFor({ state: 'attached' });
    assert.equal((await donnees()).poidsCible, 73);
    await carte.getByRole('button', { name: 'Modifier le poids cible' }).click();
    assert.equal(await feuille.getByLabel('Le poids que tu vises').inputValue(), '73');
    await feuille.getByRole('button', { name: 'Retirer la cible' }).click();
    await bloc.getByText('Pas de poids cible').waitFor();
    await page.locator('.toast', { hasText: 'Poids cible retiré' }).getByRole('button', { name: 'Annuler' }).click();
    await bloc.getByText(/^Encore/).waitFor();

    // Réglages : changer le poids de corps note la pesée du jour
    await page.getByRole('link', { name: 'Réglages' }).click();
    const champ = page.getByLabel('Poids de corps');
    assert.equal(await champ.inputValue(), '71,4');
    await champ.fill('72');
    await champ.press('Enter');
    await page.getByText('Poids de corps enregistré').waitFor();
    d = await donnees();
    assert.deepEqual([d.pesees.length, d.pesees.at(-1).kg, d.profil.poidsCorps], [22, 72, 72]);
    await ctx.close();
    assert.deepEqual(erreurs, []);
  },

  async migration(browser) {
    const { ctx, page, erreurs } = await nouveauContexte(browser);
    const { EXERCISES } = await import(path.join(RACINE, 'src/data/exercises.js'));
    const v1 = {
      version: 1, materiel: ['halteres', 'banc'], reglages: { repos: 120 },
      seances: [{ id: 'v1a', date: new Date(Date.now() - 3 * 86400000).toISOString(), type: 'haut',
        exercices: EXERCISES.map((e) => ({ exId: e.id, series: [{ poids: 20, reps: 10 }, { poids: 20, reps: 10 }] })) }],
    };
    await page.goto(URL_APP);
    await page.evaluate((j) => { localStorage.clear(); localStorage.setItem('muscu.v1', j); }, JSON.stringify(v1));
    await page.reload();
    await page.getByRole('heading', { name: 'Quel matériel as-tu ?' }).waitFor();
    assert.equal(await page.getByRole('checkbox', { name: 'Haltères' }).isChecked(), true, 'matériel v1 repris');
    await questionnaire(page);
    const accueil = page.locator('[data-ecran="accueil"]');
    assert.equal(await accueil.getByText('Séance test').count(), 0, 'exercices déjà faits : pas de test');
    assert.match(await accueil.innerText(), /\d+(,5)? kg/);
    assert.ok(await page.evaluate(() => localStorage.getItem('muscu.v1')), 'sauvegarde v1 intacte');
    const v2 = await page.evaluate(() => JSON.parse(localStorage.getItem('muscu.v2')));
    assert.equal(v2.seances.length, 1);
    assert.equal(v2.profil.repos, 120);

    // Hors ligne après la première visite
    await page.evaluate(() => navigator.serviceWorker.ready);
    await ctx.setOffline(true);
    await page.reload();
    await accueil.waitFor();
    await page.getByRole('link', { name: 'Progrès' }).click();
    await page.locator('[data-ecran="progres"] [data-historique]').first().waitFor();
    await ctx.setOffline(false);
    await ctx.close();
    assert.deepEqual(erreurs, []);
  },

  async affichage(browser) {
    // Préférences d'affichage : thème, widgets, silhouette, mouvement réduit
    const { ctx, page, erreurs } = await nouveauContexte(browser, { reducedMotion: 'reduce' });
    await questionnaire(page);
    const donnees = await page.evaluate(() => localStorage.getItem('muscu.v2'));

    await page.getByRole('link', { name: 'Réglages' }).click();
    await page.getByRole('radio', { name: 'Sombre' }).check({ force: true });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'sombre');
    await page.reload();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'sombre', 'thème gardé');
    await page.getByRole('radio', { name: 'Auto' }).check({ force: true });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), undefined);

    await page.getByRole('link', { name: 'Accueil' }).click();
    await page.getByRole('button', { name: "Personnaliser l'accueil" }).click();
    await page.getByRole('switch', { name: /Ta semaine/ }).uncheck({ force: true });
    assert.equal(await page.getByRole('switch', { name: /Séance du jour/ }).isDisabled(), true, 'séance du jour fixe');
    await page.getByRole('button', { name: 'Terminé' }).click();
    await page.reload();
    assert.equal(await page.locator('[data-ecran="accueil"] .anneau').count(), 0, 'widget masqué et gardé');
    await page.getByRole('button', { name: "Personnaliser l'accueil" }).click();
    await page.getByRole('button', { name: "Revenir à l'ordre d'origine" }).click();
    await page.getByRole('button', { name: 'Terminé' }).click();
    await page.locator('[data-ecran="accueil"] .anneau').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('muscu.v2')), donnees, 'données d’entraînement inchangées');

    await page.getByRole('link', { name: 'Exercices' }).click();
    await page.locator('[data-muscle="pectoraux"] path').first().click();
    await page.waitForFunction(() => location.hash === '#/exercices/pectoraux');

    await page.goto(URL_APP);
    await page.getByRole('button', { name: /Commencer la séance/ }).click();
    await page.locator('[data-ecran="seance"] .carte-active').waitFor();
    const ligne = page.locator('.carte-active .serie:not([data-fait="true"])').first();
    if (await ligne.locator('input.poids').count()) await ligne.locator('input.poids').fill('12');
    await ligne.locator('input.reps').fill('12');
    await ligne.locator('button.valider').click();
    // Le bandeau de repos (conseils dépliés) cache le bas : on fait défiler comme au doigt
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole('button', { name: 'Terminer la séance' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Terminer et enregistrer' }).click();
    await page.locator('[data-ecran="recap"]').waitFor();
    assert.equal(await page.locator('.pluie').count(), 0, 'pas de confettis en mouvement réduit');

    // Série de semaines, année à la salle, lecture des barres au clavier
    await page.goto(URL_APP);
    assert.match(await page.locator('[data-serie]').innerText(), /1 semaine d'affilée/);
    await page.getByRole('link', { name: 'Progrès' }).click();
    const aujourdhui = page.locator('[data-annee] [data-cle].auj');
    assert.match(await aujourdhui.getAttribute('class'), /\bn[1-4]\b/, 'la séance du jour est dans le calendrier');
    await aujourdhui.click();
    await page.locator('[data-annee] .lecture a').click();
    await page.waitForFunction(() => /^#\/progres\/./.test(location.hash));
    await page.getByRole('link', { name: 'Progrès' }).click();
    await page.locator('svg.barres').locator('..').focus();
    await page.keyboard.press('ArrowLeft');
    await page.locator('svg.barres ~ .bulle').waitFor();
    await ctx.close();
    assert.deepEqual(erreurs, []);
  },

  async rappels(browser) {
    // Ordinateur / Android : le fichier .ics est téléchargé
    const { ctx, page, erreurs } = await nouveauContexte(browser, { timezoneId: 'Europe/Paris' });
    await questionnaire(page);
    await page.getByRole('link', { name: 'Réglages' }).click();
    const carte = page.locator('[data-rappels]');
    await carte.getByText('Lundi, mercredi et vendredi dans ton agenda, avec une alerte 15 min avant.').waitFor();
    assert.equal(await carte.getByLabel('Heure de la séance').inputValue(), '18:00');
    await carte.getByLabel('Heure de la séance').fill('07:30');
    const [dl] = await Promise.all([page.waitForEvent('download'), carte.getByRole('button', { name: 'Ajouter à mon agenda' }).click()]);
    assert.equal(dl.suggestedFilename(), 'rappels-muscu.ics');
    const ics = require('fs').readFileSync(await dl.path(), 'utf8');
    const lignes = ics.replace(/\r\n /g, '').split('\r\n');
    assert.ok(lignes.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR'));
    assert.ok(lignes.includes('TRIGGER:-PT15M'));
    assert.ok(lignes.includes(`URL:${URL_APP}`));
    const debut = lignes.find((l) => l.startsWith('DTSTART:'));
    const fin = lignes.find((l) => l.startsWith('DTEND:'));
    assert.match(debut, /^DTSTART:\d{8}T073000$/);
    assert.match(fin, /^DTEND:\d{8}T081500$/, 'séance de 45 min');
    await page.getByText('Ouvre le fichier pour l’ajouter à ton agenda').waitFor();
    await page.reload();
    assert.equal(await page.locator('[data-rappels]').getByLabel('Heure de la séance').inputValue(), '07:30', 'heure gardée');
    await ctx.close();

    // iPhone : le fichier passe par le menu de partage, avec la marche à suivre
    const ios = await nouveauContexte(browser, {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
    });
    await ios.ctx.addInitScript(() => {
      navigator.canShare = (d) => Array.isArray(d?.files);
      navigator.share = async (d) => {
        const f = d.files[0];
        window.__partage = { nom: f.name, type: f.type, texte: await f.text() };
      };
    });
    await questionnaire(ios.page);
    await ios.page.getByRole('link', { name: 'Réglages' }).click();
    const carteIos = ios.page.locator('[data-rappels]');
    await carteIos.getByText(/choisis Mail et envoie-toi le fichier/).waitFor();
    await carteIos.getByRole('button', { name: 'Ajouter à mon agenda' }).click();
    await ios.page.waitForFunction(() => window.__partage);
    const partage = await ios.page.evaluate(() => window.__partage);
    assert.equal(partage.nom, 'rappels-muscu.ics');
    assert.equal(partage.type, 'text/calendar');
    assert.match(partage.texte, /DTSTART:\d{8}T180000/);
    await ios.ctx.close();
    assert.deepEqual([...erreurs, ...ios.erreurs], []);
  },

  async questionnaire(browser) {
    const { page, erreurs } = await nouveauContexte(browser);
    // « Suivant » bloqué tant que le nombre de jours cochés ne correspond pas
    await page.goto(URL_APP);
    await page.getByRole('button', { name: 'Suivant' }).click();
    await page.getByRole('radio', { name: '3 jours' }).check();
    await page.getByRole('checkbox', { name: 'Lundi' }).check();
    assert.equal(await page.getByRole('button', { name: 'Suivant' }).isDisabled(), true);
    await page.evaluate(() => localStorage.clear());
    await questionnaire(page);
    assert.deepEqual(erreurs, []);
  },
};

if (require.main === module) (async () => {
  const build = spawn(path.join(RACINE, 'node_modules/.bin/vite'), ['preview', '--port', '4173', '--strictPort'], { cwd: RACINE, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1500));
  const browser = await chromium.launch();
  let echec = false;
  for (const nom of ETAPES) {
    if (!scenarios[nom]) continue;
    try {
      await scenarios[nom](browser);
      console.log(`✓ ${nom}`);
    } catch (e) {
      echec = true;
      console.error(`✗ ${nom}\n`, e);
    }
  }
  await browser.close();
  build.kill();
  if (echec) process.exit(1);
  console.log('E2E OK');
})();
module.exports = { questionnaire, URL_APP };
