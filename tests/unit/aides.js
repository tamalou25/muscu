// Fabrique de séances pour les tests du moteur
let n = 0;
export function seance(jour, exercices, programme = { cycle: 1, semaine: 1 }) {
  return {
    id: `s${++n}`,
    date: new Date(Date.UTC(2026, 11, jour)).toISOString(),
    type: 'P',
    programme,
    exercices: exercices.map(([exId, series, opts = {}]) => ({
      exId, test: false, rir: null, ...opts,
      series: series.map(([poids, reps]) => ({ poids, reps })),
    })),
  };
}
