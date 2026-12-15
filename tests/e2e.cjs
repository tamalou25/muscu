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

const scenarios = {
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

(async () => {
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
module.exports = { questionnaire };
