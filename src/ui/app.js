import { creerStore } from '../storage.js';
import { vueReglages } from './reglages.js';
import { vueMuscles, vueListe, vueFiche } from './exercices.js';
import { vueSeance } from './seance.js';
import { vueHistorique, vueDetailSeance } from './historique.js';

const store = creerStore();
const vue = document.getElementById('vue');
const titre = document.getElementById('titre');

/* Écran allumé pendant la séance */
let verrou = null;
async function wakeLock() {
  try { if ('wakeLock' in navigator && !verrou) verrou = await navigator.wakeLock.request('screen'); verrou?.addEventListener('release', () => { verrou = null; }); }
  catch { /* refusé (batterie faible, onglet caché…) */ }
}
function libererWakeLock() { verrou?.release(); verrou = null; }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && store.getBrouillon()) wakeLock();
});

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

function naviguer(hash) {
  if (location.hash === hash) rendre();
  else location.hash = hash;
}

const ctx = { store, vue, naviguer, toast, wakeLock, libererWakeLock };

const ROUTES = [
  [/^#exercices\/(\w+)$/, 'exercices', 'Exercices', (m) => vueListe(ctx, m[1])],
  [/^#exercice\/([\w-]+)$/, 'exercices', 'Exercice', (m) => vueFiche(ctx, m[1])],
  [/^#exercices$/, 'exercices', 'Exercices', () => vueMuscles(ctx)],
  [/^#seance$/, 'seance', 'Séance', () => vueSeance(ctx)],
  [/^#historique\/([\w-]+)$/, 'historique', 'Historique', (m) => vueDetailSeance(ctx, m[1])],
  [/^#historique$/, 'historique', 'Historique', () => vueHistorique(ctx)],
  [/^#reglages$/, 'reglages', 'Réglages', () => vueReglages(ctx)],
];

function rendre() {
  let hash = location.hash || (store.getBrouillon() ? '#seance' : '#exercices');
  if (!store.estConfigure()) hash = '#reglages';
  const route = ROUTES.find(([re]) => re.test(hash)) ?? ROUTES[2];
  const [re, onglet, nom, f] = route;
  document.querySelectorAll('nav [data-onglet]').forEach((b) => b.classList.toggle('actif', b.dataset.onglet === onglet));
  titre.textContent = nom;
  f(hash.match(re) ?? []);
  window.scrollTo(0, 0);
}

document.querySelectorAll('nav [data-onglet]').forEach((b) => {
  b.onclick = () => naviguer(`#${b.dataset.onglet}`);
});
window.addEventListener('hashchange', rendre);
if (store.getBrouillon()) wakeLock();
rendre();
