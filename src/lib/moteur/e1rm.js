/** Matériel sans charge mesurable en kg : la progression se fait en reps. */
const SANS_KG = new Set(['corps', 'elastique', 'barre_traction', 'banc']);

export function modeReps(ex) {
  return ex.materiel.every((m) => SANS_KG.has(m));
}

/** Max estimé sur 1 rep (Epley). Null hors 1–15 reps ou sans charge. */
export function epley(poids, reps) {
  if (!(poids > 0) || !(reps >= 1 && reps <= 15)) return null;
  return poids * (1 + reps / 30);
}

export function e1rmExo(exo) {
  let best = null;
  for (const s of exo.series) {
    const v = epley(s.poids, s.reps);
    if (v !== null && (best === null || v > best)) best = v;
  }
  if (best === null) {
    // Toutes les séries au-delà de 15 reps : estimation prudente, comme si c'était 15.
    for (const s of exo.series) {
      const v = s.reps > 15 ? epley(s.poids, 15) : null;
      if (v !== null && (best === null || v > best)) best = v;
    }
  }
  return best;
}

const estRecup = (s) => s.programme?.semaine === 4;

/** Séances contenant l'exercice, de la plus récente à la plus ancienne. */
export function seancesDe(seances, exId) {
  return seances
    .filter((s) => s.exercices.some((x) => x.exId === exId && x.series.length > 0))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const exoDans = (seance, exId) => seance.exercices.find((x) => x.exId === exId);

/** Meilleur max estimé des 3 dernières séances hors semaine de récup. */
export function maxCourant(seances, exId) {
  const valeurs = seancesDe(seances, exId)
    .filter((s) => !estRecup(s))
    .map((s) => e1rmExo(exoDans(s, exId)))
    .filter((v) => v !== null)
    .slice(0, 3);
  return valeurs.length ? Math.max(...valeurs) : null;
}

/** Record de tout l'historique : max estimé, ou meilleur nombre de reps en mode reps. */
export function record(seances, exId, ex) {
  const exos = seancesDe(seances, exId).map((s) => exoDans(s, exId));
  const valeurs = modeReps(ex)
    ? exos.flatMap((x) => x.series.map((s) => s.reps))
    : exos.map(e1rmExo).filter((v) => v !== null);
  return valeurs.length ? Math.max(...valeurs) : null;
}
