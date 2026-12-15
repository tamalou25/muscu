// Parcours complets dans un navigateur : npm run build && node tests/e2e.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert/strict');

const RACINE = path.join(__dirname, '..');
const URL_APP = 'http://localhost:4173/muscu/';
const ETAPES = (process.env.ETAPES || 'questionnaire,seance,ecrans,migration').split(',');

async function nouveauContexte(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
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
