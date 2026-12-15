const CACHE = 'muscu-v1';
const FICHIERS = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'data/exercises.js', 'data/referentiel.js',
  'src/catalog.js', 'src/generator.js', 'src/progression.js', 'src/storage.js',
  'src/ui/app.js', 'src/ui/util.js', 'src/ui/exercices.js', 'src/ui/seance.js', 'src/ui/historique.js', 'src/ui/reglages.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord (toujours la dernière version en ligne), cache en secours (hors ligne / réseau lent).
const DELAI_RESEAU_MS = 3000;

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return; // photos : réseau direct, pas de copie
  e.respondWith(reseauPuisCache(e.request));
});

async function reseauPuisCache(req) {
  const cache = await caches.open(CACHE);
  const depuisReseau = fetch(req, { cache: 'no-cache' }).then((rep) => {
    if (rep.ok) cache.put(req, rep.clone());
    return rep;
  });
  depuisReseau.catch(() => {}); // évite une erreur non gérée quand le cache a répondu
  let minuterie;
  const trop_long = new Promise((_, rejeter) => { minuterie = setTimeout(() => rejeter(new Error('lent')), DELAI_RESEAU_MS); });
  try {
    return await Promise.race([depuisReseau, trop_long]);
  } catch {
    const enCache = await caches.match(req, { ignoreSearch: true });
    return enCache ?? depuisReseau;
  } finally {
    clearTimeout(minuterie);
  }
}
