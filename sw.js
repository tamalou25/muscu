const CACHE = 'muscu-v1';
const FICHIERS = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'data/exercises.js', 'data/referentiel.js',
  'src/catalog.js', 'src/generator.js', 'src/progression.js', 'src/storage.js',
  'src/ui/app.js', 'src/ui/util.js', 'src/ui/exercices.js', 'src/ui/seance.js', 'src/ui/historique.js', 'src/ui/reglages.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // photos : réseau direct, pas de copie
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
