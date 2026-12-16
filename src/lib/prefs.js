// Préférences d'affichage (thème, widgets, heure du rappel), stockées à part des données d'entraînement.
import { heureValide, HEURE_DEFAUT } from './rappels.js';

const CLE = 'muscu.ui';
const THEMES = ['auto', 'clair', 'sombre'];

export const PREFS_DEFAUT = { theme: 'auto', widgets: {}, conseilsRepos: true, heureRappel: HEURE_DEFAUT };

export function lirePrefs(backend = globalThis.localStorage) {
  try {
    const brut = JSON.parse(backend?.getItem(CLE) ?? 'null');
    if (!brut || typeof brut !== 'object') return structuredClone(PREFS_DEFAUT);
    return {
      theme: THEMES.includes(brut.theme) ? brut.theme : 'auto',
      widgets: brut.widgets && typeof brut.widgets === 'object' ? brut.widgets : {},
      conseilsRepos: brut.conseilsRepos !== false,
      heureRappel: heureValide(brut.heureRappel) ? brut.heureRappel : HEURE_DEFAUT,
    };
  } catch {
    return structuredClone(PREFS_DEFAUT);
  }
}

export function ecrirePrefs(backend = globalThis.localStorage, prefs) {
  try { backend?.setItem(CLE, JSON.stringify(prefs)); } catch { /* stockage plein ou bloqué : on garde en mémoire */ }
}
