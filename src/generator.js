import { parMuscle } from './catalog.js';
import { EXERCISES } from '../data/exercises.js';

export const TEMPLATES = {
  A: ['pectoraux', 'epaules', 'triceps', 'abdos'],
  B: ['dos', 'biceps', 'lombaires', 'avant_bras'],
  C: ['quadriceps', 'ischios', 'fessiers', 'mollets'],
};

export const SERIES_DEFAUT = { series: 3, repsMin: 8, repsMax: 12 };

function tirer(liste, rng) {
  return liste[Math.min(liste.length - 1, Math.floor(rng() * liste.length))];
}

/** Séance : 2 exercices pour le 1er muscle du modèle, 1 pour chacun des autres. Un muscle sans exercice faisable est sauté. */
export function genererSeance(type, materielDispo, rng = Math.random, exs = EXERCISES) {
  const choisis = new Set();
  const exercices = [];
  TEMPLATES[type].forEach((muscle, i) => {
    const nb = i === 0 ? 2 : 1;
    for (let k = 0; k < nb; k++) {
      const restants = parMuscle(exs, muscle, materielDispo).filter((e) => !choisis.has(e.id));
      if (restants.length === 0) break;
      const ex = tirer(restants, rng);
      choisis.add(ex.id);
      exercices.push({ exId: ex.id, ...SERIES_DEFAUT });
    }
  });
  return { type, exercices };
}
