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
