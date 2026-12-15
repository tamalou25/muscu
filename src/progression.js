export const REPS_CIBLE = 12;
export const PAS_KG = 2.5;

/** "22,5" → 22.5 ; arrondi à 0,5 kg ; null si vide, négatif ou pas un nombre. */
export function parsePoids(str) {
  if (str == null) return null;
  const s = String(str).trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return Math.round(Number(s) * 2) / 2;
}

/** Entier ≥ 1, sinon null. */
export function parseReps(str) {
  if (str == null) return null;
  const s = String(str).trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 ? n : null;
}

/** Dernières séries enregistrées pour un exercice (séance la plus récente), ou null. */
export function dernieresSeries(historique, exId) {
  const avec = historique
    .filter((s) => s.exercices.some((x) => x.exId === exId && x.series.length > 0))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (avec.length === 0) return null;
  return avec[0].exercices.find((x) => x.exId === exId && x.series.length > 0).series;
}

/** Si toutes les séries de la dernière séance atteignent 12 reps : +2,5 kg (sauf au poids du corps), sinon même poids. */
export function suggestion(historique, exId) {
  const series = dernieresSeries(historique, exId);
  if (!series) return null;
  const poids = Math.max(...series.map((s) => s.poids));
  const reussi = series.every((s) => s.reps >= REPS_CIBLE);
  if (!reussi) return { poids, raison: 'maintien' };
  return { poids: poids > 0 ? poids + PAS_KG : 0, raison: 'progression' };
}
