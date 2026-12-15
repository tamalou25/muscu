import { maxCourant, modeReps, seancesDe, exoDans } from './e1rm.js';

export const PHASES = {
  1: { series: 3, reps: 12, pct: 0.67 },
  2: { series: 3, reps: 10, pct: 0.72 },
  3: { series: 4, reps: 8, pct: 0.77 },
  4: { series: 2, reps: 10, pct: 0.6 },
};

export const arrondi = (x) => Math.round(x * 2) / 2;

/** Reps visées par la séance où l'exercice a été fait (10 pour une séance hors programme). */
const repsViseesDe = (seance) => PHASES[seance.programme?.semaine]?.reps ?? 10;

/** Ajustement selon « Il te restait combien de reps ? » à la dernière séance. */
export function facteurRir(dernierExo, repsVisees) {
  const { rir, series } = dernierExo;
  if (rir === 3) return 1.05;
  if (rir === 0) return series.every((s) => s.reps >= repsVisees) ? 1 : 0.95;
  return 1;
}

/** Charge maximale autorisée : +10 % sur la plus lourde charge soulevée pour 8 reps ou plus (sinon la plus lourde tout court). */
export function plafond(seances, exId, variante = null) {
  const series = seancesDe(seances, exId).flatMap((s) => exoDans(s, exId).series).filter((s) => s.poids > 0);
  const longues = series.filter((s) => s.reps >= 8);
  const ref = longues.length ? Math.max(...longues.map((s) => s.poids))
    : series.length ? Math.max(...series.map((s) => s.poids))
    : variante?.charge ?? null;
  return ref === null ? null : arrondi(ref * 1.1);
}

/**
 * Ce que l'appli propose pour un exercice cette semaine du cycle.
 * `variante` : { max, charge } de l'exercice remplacé, déjà × 0,9 (pas de séance test).
 */
export function prescrire(seances, ex, semaine, { reprise = false, variante = null } = {}) {
  const phase = PHASES[semaine];
  const aFond = semaine !== 4;
  const passees = seancesDe(seances, ex.id);

  if (modeReps(ex)) {
    if (passees.length === 0) return { mode: 'test', series: 1, reps: 0, poids: null, aFond: false };
    // Référence : dernière séance hors semaine de récup (sinon la récup ferait baisser le cycle suivant)
    const ref = passees.find((s) => s.programme?.semaine !== 4) ?? passees[0];
    const meilleures = Math.max(...exoDans(ref, ex.id).series.map((s) => s.reps));
    const reps = semaine === 4 ? Math.round(meilleures * 0.7) : reprise ? meilleures : meilleures + 1;
    return { mode: 'reps', series: phase.series, reps: Math.max(1, reps), poids: null, aFond };
  }

  const max = maxCourant(seances, ex.id) ?? variante?.max ?? null;
  if (max === null) return { mode: 'test', series: 1, reps: 0, poids: null, aFond: false };

  const facteur = passees.length ? facteurRir(exoDans(passees[0], ex.id), repsViseesDe(passees[0])) : 1;
  let poids = max * phase.pct * facteur * (reprise ? 0.9 : 1);
  const limite = plafond(seances, ex.id, variante);
  if (limite !== null) poids = Math.min(poids, limite);
  return { mode: 'kg', series: phase.series, reps: phase.reps, poids: arrondi(poids), aFond };
}
