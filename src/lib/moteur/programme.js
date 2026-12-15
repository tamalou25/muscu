import { parMuscle, isFaisable } from '../catalog.js';
import { EXERCISES } from '../../data/exercises.js';
import { modeReps } from './e1rm.js';

export const NB_EXOS = { 30: 3, 45: 4, 60: 5, 75: 6 };

/** Exercices « arrière d'épaule », choisis à la main parmi les exercices épaules. */
export const ARRIERE_EPAULE = ['oiseau-halteres', 'face-pull-elastique', 'oiseau-poulie', 'face-pull-poulie', 'oiseau-machine'];

const SEANCES = {
  F1: { nom: 'Corps complet A', muscles: ['quadriceps', 'pectoraux', 'dos', 'epaules', 'ischios', 'abdos'] },
  F2: { nom: 'Corps complet B', muscles: ['ischios', 'dos', 'pectoraux', 'quadriceps', 'biceps', 'triceps'] },
  P: { nom: 'Poussée', muscles: ['pectoraux', 'pectoraux', 'epaules', 'triceps', 'epaules', 'abdos'] },
  T: { nom: 'Tirage', muscles: ['dos', 'dos', 'biceps', 'lombaires', 'epaules_arriere', 'avant_bras'] },
  J: { nom: 'Jambes', muscles: ['quadriceps', 'ischios', 'fessiers', 'quadriceps', 'mollets', 'abdos'] },
  H: { nom: 'Haut du corps', muscles: ['pectoraux', 'dos', 'epaules', 'dos', 'biceps', 'triceps'] },
  B: { nom: 'Bas du corps', muscles: ['quadriceps', 'ischios', 'fessiers', 'mollets', 'abdos', 'lombaires'] },
};

/** Pour chaque nombre de jours : [clé, modèle, suffixe de nom]. */
export const DECOUPAGES = {
  2: [['FA', 'F1', ''], ['FB', 'F2', '']],
  3: [['P', 'P', ''], ['T', 'T', ''], ['J', 'J', '']],
  4: [['HA', 'H', ' A'], ['BA', 'B', ' A'], ['HB', 'H', ' B'], ['BB', 'B', ' B']],
  5: [['P', 'P', ''], ['T', 'T', ''], ['J', 'J', ''], ['H', 'H', ''], ['B', 'B', '']],
  6: [['PA', 'P', ' A'], ['TA', 'T', ' A'], ['JA', 'J', ' A'], ['PB', 'P', ' B'], ['TB', 'T', ' B'], ['JB', 'J', ' B']],
};

function candidats(muscle, materiel, exs) {
  if (muscle === 'epaules_arriere') {
    return exs.filter((e) => ARRIERE_EPAULE.includes(e.id) && isFaisable(e, materiel));
  }
  return parMuscle(exs, muscle, materiel);
}

const tirer = (liste, rng) => liste[Math.min(liste.length - 1, Math.floor(rng() * liste.length))];

/**
 * Programme d'un cycle. Une séance « B » évite si possible les exercices de la séance « A » de même famille.
 * `garder` : { [clé]: exIds } à conserver en tête de séance (s'ils sont faisables).
 */
export function genererProgramme({ materiel, nbJours, duree }, exs = EXERCISES, rng = Math.random, garder = {}) {
  const dispo = new Set(materiel);
  const parId = new Map(exs.map((e) => [e.id, e]));
  const nb = NB_EXOS[duree];
  const parFamille = new Map();

  const seances = DECOUPAGES[nbJours].map(([cle, modele, suffixe]) => {
    const { nom, muscles } = SEANCES[modele];
    const famille = cle[0];
    const aEviter = parFamille.get(famille) ?? new Set();
    const choisis = (garder[cle] ?? []).filter((id) => parId.has(id) && isFaisable(parId.get(id), dispo)).slice(0, nb);
    const pris = new Set(choisis);

    // 1er passage dans l'ordre des muscles, 2e passage si des muscles n'avaient aucun exercice
    for (let passe = 0; passe < 2 && choisis.length < nb; passe++) {
      for (const muscle of muscles) {
        if (choisis.length >= nb) break;
        const tous = candidats(muscle, dispo, exs).filter((e) => !pris.has(e.id));
        if (tous.length === 0) continue;
        const neufs = tous.filter((e) => !aEviter.has(e.id));
        let pool = neufs.length ? neufs : tous;
        // On préfère les exercices chargés (progression en kg), sauf pour les abdos
        const charges = pool.filter((e) => !modeReps(e));
        if (muscle !== 'abdos' && charges.length) pool = charges;
        const ex = tirer(pool, rng);
        choisis.push(ex.id);
        pris.add(ex.id);
      }
    }
    parFamille.set(famille, new Set([...aEviter, ...choisis]));
    return { cle, nom: nom + suffixe, exercices: choisis };
  });

  return { decoupage: nbJours, seances, cycle: 1, semaine: 1, index: 0, aVarier: [] };
}
