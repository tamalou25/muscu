import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

function charger({ reseau }) {
  const ecoute = {};
  const stock = new Map();
  const ajoutes = [];
  const cache = {
    put: async (req, rep) => { stock.set(new URL(req.url).pathname, rep); },
    addAll: async (reqs) => { ajoutes.push(...reqs); },
  };
  const ctx = {
    self: { addEventListener: (t, f) => { ecoute[t] = f; }, skipWaiting: () => {}, clients: { claim: () => {} } },
    location: { origin: 'https://ex.io' },
    URL, Promise, setTimeout, clearTimeout,
    Request: class { constructor(url, init = {}) { this.url = new URL(url, 'https://ex.io/muscu/').href; this.cache = init.cache; } },
    caches: {
      open: async () => cache,
      keys: async () => [],
      match: async (req) => stock.get(new URL(req.url).pathname) ?? undefined,
    },
    fetch: reseau,
  };
  vm.runInNewContext(code, ctx);
  return { ecoute, stock, ajoutes };
}

const rep = (txt) => ({ ok: true, txt, clone() { return this; } });

async function requete(ecoute, url) {
  let promesse;
  ecoute.fetch({ request: { url, method: 'GET' }, respondWith: (p) => { promesse = p; } });
  return promesse;
}

test("en ligne : le réseau passe en premier et met le cache à jour", async () => {
  const { ecoute, stock } = charger({ reseau: async () => rep('neuf') });
  stock.set('/muscu/src/ui/app.js', rep('ancien'));
  const r = await requete(ecoute, 'https://ex.io/muscu/src/ui/app.js');
  assert.equal(r.txt, 'neuf');
  assert.equal(stock.get('/muscu/src/ui/app.js').txt, 'neuf');
});

test('hors ligne : réponse depuis le cache', async () => {
  const { ecoute, stock } = charger({ reseau: async () => { throw new TypeError('offline'); } });
  stock.set('/muscu/index.html', rep('cache'));
  const r = await requete(ecoute, 'https://ex.io/muscu/index.html');
  assert.equal(r.txt, 'cache');
});

test("installation : précache sans passer par le cache HTTP du navigateur", async () => {
  const { ecoute, ajoutes } = charger({ reseau: async () => rep('x') });
  let p; ecoute.install({ waitUntil: (x) => { p = x; } }); await p;
  assert.ok(ajoutes.length > 0);
  assert.ok(ajoutes.every((r) => r.cache === 'reload'));
});

test('tous les fichiers JS de l’appli sont précachés', () => {
  const fichiers = [
    ...readdirSync(new URL('../src', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `src/${f}`),
    ...readdirSync(new URL('../src/ui', import.meta.url)).map((f) => `src/ui/${f}`),
    ...readdirSync(new URL('../data', import.meta.url)).map((f) => `data/${f}`),
  ];
  for (const f of fichiers) assert.ok(code.includes(`'${f}'`), f);
});
