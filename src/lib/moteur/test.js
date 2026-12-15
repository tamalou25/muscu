import { modeReps } from './e1rm.js';
import { arrondi } from './charge.js';

export const SERIES_TEST_MAX = 5;

/**
 * Séance test : propose la série suivante à partir des séries déjà faites.
 * Poids du corps : une seule série au maximum de reps.
 */
export function prochaineSerieTest(seriesTest, ex) {
  if (modeReps(ex)) return seriesTest.length === 0 ? { poids: 0, fin: false } : { poids: null, fin: true };
  if (seriesTest.length === 0) return { poids: null, fin: false };
  const der = seriesTest[seriesTest.length - 1];
  if (der.reps < 10 || seriesTest.length >= SERIES_TEST_MAX) return { poids: null, fin: true };
  return { poids: arrondi(der.poids * (der.reps >= 13 ? 1.2 : 1.1)), fin: false };
}
