// Records en direct et objectifs (poids × reps). Fonctions pures, sans interface.
import { epley, modeReps, record, seancesDe, exoDans } from './moteur/e1rm.js';

const JOUR = 86400000;
const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const dateSimple = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

/** Valeur comparable d'une série : reps (poids du corps) ou max estimé, reps plafonnées à 15. */
export function valeurSerie(ex, s) {
  return modeReps(ex) ? s.reps : epley(s.poids, Math.min(s.reps, 15));
}

/** Index de la meilleure série validée (null = pas validée) qui bat le record de l'historique ; -1 sinon ou sans historique. */
export function serieRecord(seances, ex, series) {
  const rec = record(seances, ex.id, ex);
  if (rec === null) return -1;
  let mieux = rec + 1e-9;
  let i = -1;
  series.forEach((s, k) => {
    const v = s ? valeurSerie(ex, s) : null;
    if (v !== null && v > mieux) { mieux = v; i = k; }
  });
  return i;
}

export const atteint = (o, s) => s.poids >= o.poids && s.reps >= o.reps;

/** Date (ISO) de la première séance où une série atteint l'objectif, ou null. */
export function atteintLe(seances, o) {
  const s = seancesDe(seances, o.exId).reverse().find((x) => exoDans(x, o.exId).series.some((r) => atteint(o, r)));
  return s ? s.date : null;
}

/** Meilleure série de l'historique d'un exercice ({ poids, reps, date }, la première en cas d'égalité), ou null. */
export function meilleureSerie(seances, ex) {
  let meilleure = null;
  let v = -Infinity;
  for (const s of seancesDe(seances, ex.id).reverse()) {
    for (const r of exoDans(s, ex.id).series) {
      const x = valeurSerie(ex, r);
      if (x !== null && x > v) { v = x; meilleure = { poids: r.poids, reps: r.reps, date: s.date }; }
    }
  }
  return meilleure;
}

/** Rapport (0 à 1) entre la meilleure série de l'historique et l'objectif, et cette meilleure série. */
export function progression(seances, o, ex) {
  const meilleure = meilleureSerie(seances, ex);
  if (atteintLe(seances, o)) return { ratio: 1, meilleure };
  if (!meilleure) return { ratio: 0, meilleure: null };
  return { ratio: Math.min(0.99, valeurSerie(ex, meilleure) / valeurSerie(ex, o)), meilleure };
}

/**
 * Quand l'objectif sera-t-il atteint au rythme actuel ? Tendance linéaire des 8 dernières semaines
 * (hors semaines de récupération, au moins 3 séances sur au moins 7 jours).
 * → { type: 'inconnu' } | { type: 'proche' } | { type: 'date', date } | { type: 'lointain' }
 */
export function estimation(seances, o, ex, maintenant = new Date()) {
  const t0 = maintenant.getTime() - 56 * JOUR;
  const pts = seancesDe(seances, o.exId)
    .filter((s) => s.programme?.semaine !== 4)
    .map((s) => {
      const vals = exoDans(s, o.exId).series.map((r) => valeurSerie(ex, r)).filter((v) => v !== null);
      return { x: new Date(s.date).getTime(), y: vals.length ? Math.max(...vals) : null };
    })
    .filter((p) => p.y !== null && p.x >= t0 && p.x <= maintenant.getTime());
  if (pts.length < 3) return { type: 'inconnu' };
  const xs = pts.map((p) => p.x / JOUR);
  if (Math.max(...xs) - Math.min(...xs) < 7) return { type: 'inconnu' };
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  const pente = xs.reduce((a, x, i) => a + (x - mx) * (pts[i].y - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (!(pente > 0)) return { type: 'inconnu' };
  const aujourdhui = my + pente * (maintenant.getTime() / JOUR - mx);
  const jours = (valeurSerie(ex, o) - aujourdhui) / pente;
  if (jours < 7) return { type: 'proche' };
  if (jours > 365) return { type: 'lointain' };
  return { type: 'date', date: new Date(maintenant.getTime() + Math.round(jours) * JOUR) };
}

/** Message d'erreur pour un objectif saisi, ou null s'il est valable. */
export function erreurObjectif(seances, ex, { poids, reps }) {
  const enReps = modeReps(ex);
  if (!enReps && !(poids > 0 && poids < 1000)) return 'Indique le poids visé.';
  if (!(Number.isInteger(reps) && reps >= 1 && reps <= 50)) return 'Indique un nombre de reps entre 1 et 50.';
  const deja = atteintLe(seances, { exId: ex.id, poids: enReps ? 0 : poids, reps });
  return deja ? `Déjà réussi le ${dateSimple(deja)} : vise plus haut.` : null;
}

export function ajouterObjectif(d, ex, { poids, reps }, maintenant = new Date()) {
  const o = { id: nouvelId(), exId: ex.id, poids: modeReps(ex) ? 0 : poids, reps, creeLe: maintenant.toISOString() };
  d.objectifs = [...(d.objectifs ?? []), o];
  return o.id;
}

export function modifierObjectif(d, id, { poids, reps }) {
  const o = d.objectifs?.find((x) => x.id === id);
  if (o) Object.assign(o, { poids: o.poids === 0 ? 0 : poids, reps });
}

/** Retire un objectif ; renvoie de quoi le remettre (« Annuler »). */
export function supprimerObjectif(d, id) {
  const i = (d.objectifs ?? []).findIndex((o) => o.id === id);
  if (i < 0) return null;
  const [objectif] = d.objectifs.splice(i, 1);
  return { objectif, i };
}

export function restaurerObjectif(d, retire) {
  if (!retire) return;
  d.objectifs ??= [];
  if (d.objectifs.some((o) => o.id === retire.objectif.id)) return;
  d.objectifs.splice(Math.min(retire.i, d.objectifs.length), 0, retire.objectif);
}

/** Objectifs encore ouverts que `serie` atteint, et qu'aucune série précédente de la séance (`avant`) n'avait atteints. */
export function objectifsDeSerie(objectifs, seances, exId, avant, serie) {
  return (objectifs ?? []).filter((o) => o.exId === exId && atteint(o, serie) && !avant.some((s) => atteint(o, s)) && !atteintLe(seances, o));
}
