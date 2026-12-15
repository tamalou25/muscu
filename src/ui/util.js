import { EXERCISES } from '../../data/exercises.js';
import { MUSCLES, MATERIEL } from '../../data/referentiel.js';

export const PAR_ID = new Map(EXERCISES.map((e) => [e.id, e]));
export const LABEL_MUSCLE = Object.fromEntries(MUSCLES.map((m) => [m.key, m.label]));
export const LABEL_MATERIEL = Object.fromEntries(MATERIEL.map((m) => [m.key, m.label]));

const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

/** Échappe le texte inséré dans du HTML. */
export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function imageUrl(ex, n = 0) {
  return ex.image ? `${IMG_BASE}${ex.image}/${n}.jpg` : null;
}

/** <img> qui se masque si la photo ne charge pas (hors ligne, lien cassé). */
export function img(ex, n = 0, cls = '') {
  const url = imageUrl(ex, n);
  if (!url) return '';
  return `<img class="${cls}" src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">`;
}

export function kg(n) {
  return `${String(n).replace('.', ',')} kg`;
}

export function dateFr(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function volume(seance) {
  return seance.exercices.reduce((t, x) => t + x.series.reduce((u, s) => u + s.poids * s.reps, 0), 0);
}

export function nouvelId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
