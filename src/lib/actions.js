// Actions sur les données (fonctions qui modifient l'objet `d` reçu). Aucune dépendance à l'interface.
import { EXERCISES } from '../data/exercises.js';
import { genererProgramme } from './moteur/programme.js';
import { prescrire } from './moteur/charge.js';
import { prochaineSerieTest } from './moteur/test.js';
import { avancer, enReprise, stagne } from './moteur/cycle.js';
import { maxCourant, record, modeReps, seancesDe, exoDans } from './moteur/e1rm.js';
import { parsePoids, parseReps } from './saisie.js';
import { atteintLe } from './objectifs.js';

export const PAR_ID = new Map(EXERCISES.map((e) => [e.id, e]));
const fmt = (n) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const estConfigure = (d) => Boolean(d.profil?.jours?.length && d.profil?.duree && d.programme);

/** (Re)génère le programme : semaine 1 d'un nouveau cycle ; historique et « à varier » conservés. */
export function configurer(d, profil, rng = Math.random) {
  adopter(d, profil, apercu(profil, rng));
}

/** Programme proposé pour un profil (sans rien enregistrer). */
export function apercu(profil, rng = Math.random) {
  return genererProgramme({ materiel: profil.materiel, nbJours: profil.jours.length, duree: profil.duree }, EXERCISES, rng);
}

/** Enregistre le profil et le programme choisi. */
export function adopter(d, profil, programme) {
  const ancien = d.programme;
  d.profil = { ...profil, poidsCorps: profil.poidsCorps ?? d.profil?.poidsCorps ?? null, jours: [...profil.jours].sort((a, b) => a - b) };
  d.programme = {
    ...structuredClone(programme), semaine: 1, index: 0,
    cycle: ancien ? ancien.cycle + 1 : 1, aVarier: ancien?.aVarier ?? [], variantes: {},
  };
}

/** Remplace un exercice d'une séance du programme (choix manuel ou variante). */
export function remplacerExercice(d, cle, ancien, nouveau) {
  const s = d.programme.seances.find((x) => x.cle === cle);
  const i = s.exercices.indexOf(ancien);
  if (i >= 0) s.exercices[i] = nouveau;
}

export function accepterVariante(d, cle, ancien, nouveau) {
  const max = maxCourant(d.seances, ancien);
  const charges = seancesDe(d.seances, ancien).flatMap((s) => exoDans(s, ancien).series.map((r) => r.poids));
  const charge = charges.length ? Math.max(...charges) : null;
  remplacerExercice(d, cle, ancien, nouveau);
  d.programme.variantes = { ...(d.programme.variantes ?? {}) };
  if (max !== null) d.programme.variantes[nouveau] = { max: max * 0.9, charge: charge === null ? null : charge * 0.9 };
  d.programme.aVarier = d.programme.aVarier.filter((x) => x !== ancien);
}

export function refuserVariante(d, ancien) {
  d.programme.aVarier = d.programme.aVarier.filter((x) => x !== ancien);
}

/** Prochain jour d'entraînement (0 = lundi) à partir d'aujourd'hui. */
export function prochainJour(profil, maintenant = new Date()) {
  const auj = (maintenant.getDay() + 6) % 7;
  const jours = [...profil.jours].sort((a, b) => a - b);
  const j = jours.find((x) => x >= auj) ?? jours[0];
  const ecart = (j - auj + 7) % 7;
  const date = new Date(maintenant); date.setDate(date.getDate() + ecart);
  return { jour: j, aujourdhui: ecart === 0, date };
}

export function seanceDuJour(d, maintenant = new Date()) {
  const p = d.programme;
  const seance = p.seances[p.index];
  const reprise = enReprise(d.seances, maintenant);
  const prescriptions = new Map(seance.exercices.filter((id) => PAR_ID.has(id)).map((id) => [
    id, prescrire(d.seances, PAR_ID.get(id), p.semaine, { reprise, variante: p.variantes?.[id] ?? null }),
  ]));
  return { seance, prescriptions, reprise, semaine: p.semaine, cycle: p.cycle };
}

function lignes(prescription, ex) {
  if (prescription.mode === 'test') {
    const { poids } = prochaineSerieTest([], ex);
    return [{ poids: fmt(poids), reps: '', fait: false, aFond: false }];
  }
  const poids = prescription.mode === 'reps' ? '0' : fmt(prescription.poids);
  return Array.from({ length: prescription.series }, (_, i) => ({
    poids, reps: '', fait: false, aFond: prescription.aFond && i === prescription.series - 1,
  }));
}

export function demarrerSeance(d, maintenant = new Date()) {
  const { seance, prescriptions, reprise, semaine, cycle } = seanceDuJour(d, maintenant);
  d.brouillon = {
    cle: seance.cle, nom: seance.nom, debut: maintenant.toISOString(), reprise,
    programme: { cycle, semaine }, actif: 0,
    exercices: [...prescriptions].map(([exId, prescription]) => ({
      exId, prescription, rir: null, testFini: false, series: lignes(prescription, PAR_ID.get(exId)),
    })),
  };
}

/** Séance test : après une série validée, ajoute la suivante ou termine le test. */
export function suiteTest(d, i) {
  const x = d.brouillon.exercices[i];
  const faites = x.series.filter((s) => s.fait).map((s) => ({ poids: parsePoids(s.poids) ?? 0, reps: parseReps(s.reps) ?? 0 }));
  const { poids, fin } = prochaineSerieTest(faites, PAR_ID.get(x.exId));
  x.testFini = fin;
  if (!fin) x.series.push({ poids: fmt(poids), reps: '', fait: false, aFond: false });
}

export function abandonnerSeance(d) { d.brouillon = null; }

export function terminerSeance(d, maintenant = new Date()) {
  const b = d.brouillon;
  const exercices = b.exercices.map((x) => {
    const ex = PAR_ID.get(x.exId);
    const series = x.series.filter((s) => s.fait).map((s) => ({
      poids: modeReps(ex) ? 0 : parsePoids(s.poids), reps: parseReps(s.reps), ...(s.aFond ? { aFond: true } : {}),
    })).filter((s) => s.poids !== null && s.reps !== null);
    return { exId: x.exId, test: x.prescription.mode === 'test', rir: x.rir, series };
  }).filter((x) => x.series.length > 0);
  if (exercices.length === 0) return { ok: false, erreur: 'Aucune série validée.' };

  const avant = new Map(exercices.map((x) => [x.exId, record(d.seances, x.exId, PAR_ID.get(x.exId))]));
  const ouverts = (d.objectifs ?? []).filter((o) => !atteintLe(d.seances, o));
  const seance = { id: nouvelId(), date: maintenant.toISOString(), type: b.cle, programme: b.programme, exercices };
  d.seances.push(seance);

  const records = exercices
    .filter((x) => avant.get(x.exId) !== null && record(d.seances, x.exId, PAR_ID.get(x.exId)) > avant.get(x.exId))
    .map((x) => x.exId);
  const objectifs = ouverts.filter((o) => atteintLe(d.seances, o)).map(({ exId, poids, reps }) => ({ exId, poids, reps }));

  const courante = d.programme?.seances[d.programme.index];
  // N'avance que si le brouillon correspond bien à la séance prévue (pas après un « Modifier mon programme »)
  if (d.programme && b.programme && b.programme.cycle === d.programme.cycle && courante?.cle === b.cle) {
    const aVarier = new Set(d.programme.aVarier);
    for (const x of exercices) {
      if (stagne(d.seances, PAR_ID.get(x.exId))) aVarier.add(x.exId); else aVarier.delete(x.exId);
    }
    d.programme = avancer({ ...d.programme, aVarier: [...aVarier] });
  }
  d.brouillon = null;
  return {
    ok: true,
    recap: {
      duree: Math.max(1, Math.round((maintenant - new Date(b.debut)) / 60000)),
      volume: exercices.reduce((t, x) => t + x.series.reduce((u, s) => u + s.poids * s.reps, 0), 0),
      series: exercices.reduce((t, x) => t + x.series.length, 0),
      records,
      objectifs,
      nom: b.nom,
    },
  };
}
