export { MUSCLES, MATERIEL } from '../data/referentiel.js';

/** Matériel effectivement disponible : le poids du corps toujours, et un banc inclinable compte comme banc plat. */
function disponible(materielDispo) {
  const dispo = new Set(materielDispo);
  dispo.add('corps');
  if (dispo.has('banc_incline')) dispo.add('banc');
  return dispo;
}

export function isFaisable(ex, materielDispo) {
  const dispo = disponible(materielDispo);
  return ex.materiel.every((m) => dispo.has(m));
}

export function parMuscle(exs, muscle, materielDispo) {
  return exs
    .filter((e) => e.muscle === muscle && isFaisable(e, materielDispo))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}
