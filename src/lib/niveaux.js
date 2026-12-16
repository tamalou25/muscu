// Niveaux de force par muscle (fonctions pures).
// Repères indicatifs (adulte, d'après les standards publics de force) :
//   - en kg : max estimé sur 1 rep ÷ poids de corps (haltères : un haltère) ;
//   - au poids du corps : meilleures reps d'affilée.
// Seuils = entrée dans Novice, Intermédiaire, Avancé, Élite. En dessous : Débutant.
import { MUSCLES } from '../data/referentiel.js';
import { seancesDe, exoDans, e1rmExo, modeReps } from './moteur/e1rm.js';

export const NIVEAUX = ['Débutant', 'Novice', 'Intermédiaire', 'Avancé', 'Élite'];

export const REPERES = {
  pectoraux: { 'developpe-couche-barre': [0.75, 1.25, 1.75, 2], 'developpe-couche-halteres': [0.35, 0.5, 0.75, 1], 'developpe-incline-barre': [0.65, 1.05, 1.5, 1.8], 'developpe-incline-halteres': [0.3, 0.45, 0.65, 0.9], pompes: [15, 30, 50, 70] },
  dos: { 'rowing-barre': [0.75, 1, 1.5, 1.75], 'rowing-haltere-un-bras': [0.35, 0.55, 0.75, 1], tractions: [5, 12, 20, 28], 'tractions-supination': [6, 13, 22, 30] },
  epaules: { 'developpe-militaire-barre': [0.55, 0.8, 1.1, 1.4], 'developpe-militaire-halteres': [0.25, 0.4, 0.6, 0.8], 'elevations-laterales': [0.1, 0.2, 0.3, 0.4] },
  biceps: { 'curl-barre': [0.4, 0.6, 0.85, 1.15], 'curl-halteres': [0.2, 0.3, 0.45, 0.65], 'curl-marteau': [0.2, 0.35, 0.5, 0.7] },
  triceps: { 'developpe-couche-serre': [0.6, 1, 1.4, 1.75], 'barre-front': [0.3, 0.5, 0.75, 1], 'dips-barres': [8, 18, 30, 42], 'pompes-diamant': [10, 25, 40, 55] },
  quadriceps: { 'squat-barre': [1.25, 1.5, 2.25, 2.75], 'squat-avant-barre': [1, 1.25, 1.75, 2.25], 'squat-goblet': [0.35, 0.55, 0.8, 1.05] },
  ischios: { 'souleve-roumain-barre': [1, 1.5, 2, 2.5], 'souleve-roumain-halteres': [0.4, 0.6, 0.85, 1.1] },
  fessiers: { 'hip-thrust-barre': [1, 1.75, 2.5, 3.25] },
  lombaires: { 'souleve-terre-barre': [1.5, 2, 2.5, 3] },
};

/** Muscles qui ont des repères (les autres : « pas de repère »). */
export const MUSCLES_REPERES = MUSCLES.filter((m) => REPERES[m.key]);

const estRecup = (s) => s.programme?.semaine === 4;

/** Valeur actuelle d'un exercice : meilleure des 3 dernières séances hors récup (max estimé en kg, reps sinon). */
export function valeurActuelle(seances, ex) {
  const reps = modeReps(ex);
  const v = seancesDe(seances, ex.id).filter((s) => !estRecup(s)).map((s) => {
    const x = exoDans(s, ex.id);
    return reps ? Math.max(...x.series.map((r) => r.reps)) : e1rmExo(x);
  }).filter((x) => x !== null).slice(0, 3);
  return v.length ? Math.max(...v) : null;
}

/** Score continu 0–4 : niveau atteint (partie entière) et avancée vers le suivant. */
export function score(valeur, seuils) {
  let n = 0;
  while (n < seuils.length && valeur >= seuils[n]) n++;
  if (n === seuils.length) return n;
  const bas = n === 0 ? 0 : seuils[n - 1];
  return n + Math.max(0, (valeur - bas) / (seuils[n] - bas));
}

/**
 * Niveau de chaque muscle qui a des repères, d'après le meilleur exercice fait.
 * Exercices en kg ignorés sans poids de corps. Renvoie [{ muscle, label, niveau (0–4) | null, exId, valeur, enReps, prochain }]
 * où `prochain` = { niveau, valeur } à atteindre sur cet exercice, ou null (Élite).
 */
export function niveauxParMuscle(seances, parId, poidsCorps) {
  const pc = poidsCorps > 0 ? poidsCorps : null;
  return MUSCLES_REPERES.map(({ key, label }) => {
    let mieux = null;
    for (const [exId, seuils] of Object.entries(REPERES[key])) {
      const ex = parId.get(exId);
      if (!ex) continue;
      const enReps = modeReps(ex);
      if (!enReps && !pc) continue;
      const valeur = valeurActuelle(seances, ex);
      if (valeur === null) continue;
      const s = score(enReps ? valeur : valeur / pc, seuils);
      if (!mieux || s > mieux.s) mieux = { s, exId, valeur, enReps, seuils };
    }
    if (!mieux) return { muscle: key, label, niveau: null };
    const niveau = Math.floor(mieux.s);
    const prochain = niveau >= 4 ? null : {
      niveau: niveau + 1,
      valeur: mieux.enReps ? mieux.seuils[niveau] : Math.round(mieux.seuils[niveau] * pc * 2) / 2,
    };
    return { muscle: key, label, niveau, avance: mieux.s - niveau, exId: mieux.exId, valeur: mieux.valeur, enReps: mieux.enReps, prochain };
  });
}

/** Poids de corps saisi : nombre en kg (30–250), ou null si invalide. */
export function lirePoidsCorps(texte) {
  const n = Number(String(texte).trim().replace(',', '.'));
  return Number.isFinite(n) && n >= 30 && n <= 250 ? Math.round(n * 10) / 10 : null;
}
