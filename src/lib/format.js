export const kg = (n) => `${String(Math.round(n * 10) / 10).replace('.', ',')} kg`;
export const nombre = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
export const JOURS_LONGS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

export function dateCourte(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Texte court d'une prescription : « 3 × 12 · 20 kg », « 3 × 16 reps », « Séance test ». */
export function texteConsigne(p) {
  if (p.mode === 'test') return 'Séance test';
  if (p.mode === 'reps') return `${p.series} × ${p.reps}${p.aFond ? '+' : ''} reps`;
  return `${p.series} × ${p.reps}${p.aFond ? '+' : ''} · ${kg(p.poids)}`;
}

export const urlImage = (image, n = 0) =>
  image ? `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${image}/${n}.jpg` : null;

/** Recherche YouTube de l'exercice (pas de lien vers une vidéo précise). */
export const urlVideo = (nom) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nom} technique`)}`;

export function dateLongue(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Nom lisible d'une séance enregistrée (« Poussée », ou le type brut pour les anciennes). */
export function nomSeance(d, type) {
  return d.programme?.seances.find((s) => s.cle === type)?.nom
    ?? { P: 'Poussée', T: 'Tirage', J: 'Jambes', H: 'Haut du corps', B: 'Bas du corps', FA: 'Corps complet A', FB: 'Corps complet B' }[type]
    ?? type;
}

export const volumeTexte = (v) => (v >= 1000 ? `${nombre(v / 1000)} t` : `${nombre(v)} kg`);
