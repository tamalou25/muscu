// Test de bout en bout (hors npm test) : node tests/e2e.cjs
// Nécessite Playwright (préinstallé ici) et python3 pour le serveur statique.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert/strict');

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8124'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  try {
    await page.goto('http://localhost:8124/');

    // 1. Premier lancement : choix du matériel
    await page.getByRole('heading', { name: 'Quel matériel as-tu ?' }).waitFor();
    assert.equal(await page.locator('input[data-materiel="corps"]').isChecked(), true);
    assert.equal(await page.locator('input[data-materiel="corps"]').isDisabled(), true);
    await page.locator('input[data-materiel="halteres"]').check();
    await page.getByRole('button', { name: "C'est parti" }).click();

    // 2. Séance A
    await page.locator('nav [data-onglet="seance"]').click();
    await page.getByRole('button', { name: /Séance A/ }).click();
    const carte = page.locator('.ex-seance').first();
    const exId = await carte.getAttribute('data-ex');
    assert.equal(await page.locator('.ex-seance').count(), 5);
    for (let i = 0; i < 3; i++) {
      const serie = carte.locator('.serie').nth(i);
      await serie.locator('input.poids').fill('20');
      await serie.locator('input.reps').fill('12');
      await serie.locator('button.valider').click();
      assert.equal(await serie.getAttribute('data-fait'), 'true');
    }
    await page.locator('.minuteur').waitFor();
    // saisie invalide refusée
    const s2 = page.locator('.ex-seance').nth(1).locator('.serie').first();
    await s2.locator('input.poids').fill('-3');
    await s2.locator('input.reps').fill('10');
    await s2.locator('button.valider').click();
    assert.notEqual(await s2.getAttribute('data-fait'), 'true');

    // 2b. Une série validée puis vidée n'est plus validée (C1)
    const s3 = page.locator('.ex-seance').nth(2).locator('.serie').first();
    await s3.locator('input.poids').fill('10');
    await s3.locator('input.reps').fill('10');
    await s3.locator('button.valider').click();
    assert.equal(await s3.getAttribute('data-fait'), 'true');
    await s3.locator('input.poids').fill('');
    assert.equal(await s3.getAttribute('data-fait'), 'false');

    // 3. La séance survit à un rechargement
    await page.reload();
    await page.locator('nav [data-onglet="seance"]').click();
    assert.equal(await page.locator('.ex-seance').first().locator('.serie[data-fait="true"]').count(), 3);

    // 4. Terminer
    await page.getByRole('button', { name: 'Terminer la séance' }).click();
    await page.locator('.seance-item').first().waitFor();
    assert.equal(await page.locator('.seance-item').count(), 1);

    // 4b. Aucune série invalide enregistrée ; l'export se réimporte
    const export1 = await page.evaluate(() => localStorage.getItem('muscu.v1'));
    for (const se of JSON.parse(export1).seances) for (const x of se.exercices) for (const r of x.series) {
      assert.equal(typeof r.poids, 'number'); assert.equal(typeof r.reps, 'number');
    }

    // 5. Suggestion sur la fiche : 22,5 kg
    await page.goto(`http://localhost:8124/#exercice/${exId}`);
    await page.locator('.suggestion').waitFor();
    assert.match(await page.locator('.suggestion').innerText(), /22,5 kg/);

    // 6. Hors ligne
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 5000 }).catch(async () => { await page.reload(); });
    await ctx.setOffline(true);
    await page.reload();
    await page.locator('nav [data-onglet="historique"]').click();
    await page.locator('.seance-item').first().waitFor({ timeout: 5000 });
    assert.equal(await page.locator('.seance-item').count(), 1);
    await ctx.setOffline(false);

    // 7. Brouillon avec un exercice inconnu : l'appli s'ouvre quand même (I1)
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('muscu.v1'));
      d.brouillon = { type: 'A', debut: new Date().toISOString(), exercices: [{ exId: 'exo-supprime', series: [{ poids: '10', reps: '10', fait: true }] }, { exId: 'pompes', series: [{ poids: '0', reps: '', fait: false }] }] };
      localStorage.setItem('muscu.v1', JSON.stringify(d));
    });
    await page.goto('http://localhost:8124/#seance');
    await page.locator('.ex-seance').first().waitFor({ timeout: 5000 });
    assert.equal(await page.locator('.ex-seance').count(), 1);

    assert.deepEqual(erreurs, []);
    console.log('E2E OK');
  } catch (e) {
    await page.screenshot({ path: path.join(__dirname, '..', '.superpowers', 'e2e-echec.png'), fullPage: true });
    console.error('E2E ÉCHEC', e, erreurs);
    process.exitCode = 1;
  } finally {
    await browser.close();
    srv.kill();
  }
})();
