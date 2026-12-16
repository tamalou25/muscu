// État réactif des préférences d'affichage (thème + widgets par onglet).
import { lirePrefs, ecrirePrefs } from './prefs.js';
import { WIDGETS, normaliser, deplacer, basculer } from './widgets.js';

export const ui = $state(lirePrefs());

const COULEUR_BARRE = { clair: '#F5F4EF', sombre: '#0E1116' };

/** Applique le thème choisi à <html> (auto = suit le téléphone). */
export function appliquerTheme() {
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  if (ui.theme === 'auto') delete r.dataset.theme;
  else r.dataset.theme = ui.theme;
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
    if (ui.theme === 'auto') m.content = m.media.includes('dark') ? COULEUR_BARRE.sombre : COULEUR_BARRE.clair;
    else m.content = COULEUR_BARRE[ui.theme];
  }
}

export function choisirTheme(t) {
  ui.theme = t;
  ecrirePrefs(undefined, $state.snapshot(ui));
  appliquerTheme();
}

/** Conseils et vidéo dans le bandeau de repos : affichés ou repliés. */
export function basculerConseils() {
  ui.conseilsRepos = !ui.conseilsRepos;
  ecrirePrefs(undefined, $state.snapshot(ui));
}

/** Heure des rappels de séance (« HH:MM »), gardée pour la prochaine fois. */
export function choisirHeureRappel(h) {
  ui.heureRappel = h;
  ecrirePrefs(undefined, $state.snapshot(ui));
}

/** Widgets d'un onglet, dans l'ordre, avec leur visibilité. */
export function widgets(onglet) {
  return normaliser(ui.widgets[onglet], WIDGETS[onglet]);
}

function changer(onglet, liste) {
  ui.widgets[onglet] = liste;
  ecrirePrefs(undefined, $state.snapshot(ui));
}

export const monter = (onglet, id) => changer(onglet, deplacer(widgets(onglet), id, -1));
export const descendre = (onglet, id) => changer(onglet, deplacer(widgets(onglet), id, 1));
export const afficherMasquer = (onglet, id) => changer(onglet, basculer(widgets(onglet), id, WIDGETS[onglet]));
export const reinitialiser = (onglet) => changer(onglet, normaliser(undefined, WIDGETS[onglet]));
