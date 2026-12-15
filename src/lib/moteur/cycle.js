import { isFaisable } from '../catalog.js';
import { modeReps, seancesDe, exoDans, e1rmExo } from './e1rm.js';

const JOUR_MS = 24 * 3600 * 1000;
export const PAUSE_JOURS = 14;

/** Passe à la séance suivante ; après la semaine 4, nouveau cycle. */
export function avancer(programme) {
  let { cycle, semaine, index } = programme;
  index += 1;
  if (index >= programme.seances.length) {
    index = 0;
    semaine += 1;
    if (semaine > 4) { semaine = 1; cycle += 1; }
  }
  return { ...programme, cycle, semaine, index };
}

/** Vrai si la dernière séance date de plus de 14 jours. */
export function enReprise(seances, maintenant = new Date()) {
  if (seances.length === 0) return false;
  const derniere = Math.max(...seances.map((s) => Date.parse(s.date)));
  return maintenant.getTime() - derniere > PAUSE_JOURS * JOUR_MS;
}

/** Valeur d'une séance pour comparer les progrès : max estimé, ou meilleures reps en mode reps. */
function valeur(seance, ex) {
  const exo = exoDans(seance, ex.id);
  return modeReps(ex) ? Math.max(...exo.series.map((s) => s.reps)) : e1rmExo(exo);
}

/** Vrai si les 3 dernières séances (hors récup) n'ont pas battu le record d'avant, ou si on dépasse 20 reps au poids du corps. */
export function stagne(seances, ex) {
  const liste = seancesDe(seances, ex.id); // plus récente d'abord
  if (modeReps(ex) && liste.length && valeur(liste[0], ex) > 20) return true;
  const valeurs = liste.filter((s) => s.programme?.semaine !== 4).map((s) => valeur(s, ex)).filter((v) => v !== null);
  if (valeurs.length < 4) return false;
  const recents = valeurs.slice(0, 3);
  const recordAvant = Math.max(...valeurs.slice(3));
  return Math.max(...recents) <= recordAvant;
}

/** Autre exercice du même muscle, faisable, hors `exclus` ; de préférence avec un autre matériel. */
export function variante(ex, exs, materiel, exclus) {
  const cle = (e) => [...e.materiel].sort().join('+');
  const possibles = exs
    .filter((e) => e.muscle === ex.muscle && e.id !== ex.id && !exclus.has(e.id) && isFaisable(e, materiel))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  return possibles.find((e) => cle(e) !== cle(ex)) ?? possibles[0] ?? null;
}

/** Variantes proposées au début d'un nouveau cycle pour les exercices marqués « à varier ». */
export function propositionsNouveauCycle(programme, seances, exs, materiel) {
  const parId = new Map(exs.map((e) => [e.id, e]));
  const exclus = new Set(programme.seances.flatMap((s) => s.exercices));
  const props = [];
  for (const s of programme.seances) {
    for (const id of s.exercices) {
      if (!programme.aVarier.includes(id) || !parId.has(id)) continue;
      const v = variante(parId.get(id), exs, materiel, exclus);
      if (v) { props.push({ cle: s.cle, ancien: id, nouveau: v.id }); exclus.add(v.id); }
    }
  }
  return props;
}
