import { test, expect } from 'vitest';
import { genererProgramme, NB_EXOS, ARRIERE_EPAULE } from '../../src/lib/moteur/programme.js';
import { isFaisable } from '../../src/lib/catalog.js';
import { EXERCISES } from '../../src/data/exercises.js';

const parId = new Map(EXERCISES.map((e) => [e.id, e]));
const zero = () => 0;

test('NB_EXOS selon la durée', () => {
  expect(NB_EXOS).toEqual({ 30: 3, 45: 4, 60: 5, 75: 6 });
});

test('3 jours, 45 min, haltères : Poussée / Tirage / Jambes de 4 exercices', () => {
  const p = genererProgramme({ materiel: ['halteres'], nbJours: 3, duree: 45 }, EXERCISES, zero);
  expect(p.seances.map((s) => s.cle)).toEqual(['P', 'T', 'J']);
  expect(p.seances.map((s) => s.nom)).toEqual(['Poussée', 'Tirage', 'Jambes']);
  for (const s of p.seances) expect(s.exercices).toHaveLength(4);
  expect(p).toMatchObject({ decoupage: 3, cycle: 1, semaine: 1, index: 0, aVarier: [] });
  expect(parId.get(p.seances[0].exercices[0]).muscle).toBe('pectoraux');
});

test('4 jours : Haut A et Haut B sans exercice commun', () => {
  const p = genererProgramme({ materiel: ['halteres', 'banc'], nbJours: 4, duree: 60 }, EXERCISES, Math.random);
  expect(p.seances.map((s) => s.cle)).toEqual(['HA', 'BA', 'HB', 'BB']);
  const [ha, , hb] = p.seances;
  expect(ha.exercices.filter((id) => hb.exercices.includes(id))).toEqual([]);
});

test('2, 5 et 6 jours', () => {
  const g = (n) => genererProgramme({ materiel: ['halteres'], nbJours: n, duree: 45 }).seances.map((s) => s.cle);
  expect(g(2)).toEqual(['FA', 'FB']);
  expect(g(5)).toEqual(['P', 'T', 'J', 'H', 'B']);
  expect(g(6)).toEqual(['PA', 'TA', 'JA', 'PB', 'TB', 'JB']);
});

test('poids du corps seul, 6 jours, 75 min : pas de doublon ni de trou', () => {
  for (let i = 0; i < 20; i++) {
    const p = genererProgramme({ materiel: [], nbJours: 6, duree: 75 });
    for (const s of p.seances) {
      expect(s.exercices.length).toBeGreaterThanOrEqual(3);
      expect(s.exercices.length).toBeLessThanOrEqual(6);
      expect(new Set(s.exercices).size).toBe(s.exercices.length);
      for (const id of s.exercices) {
        expect(parId.has(id)).toBe(true);
        expect(isFaisable(parId.get(id), new Set())).toBe(true);
      }
    }
  }
});

test('Tirage avec matériel : un exercice arrière d\'épaule', () => {
  const p = genererProgramme({ materiel: ['halteres'], nbJours: 3, duree: 75 }, EXERCISES, zero);
  expect(p.seances[1].exercices.some((id) => ARRIERE_EPAULE.includes(id))).toBe(true);
});

test('garder conserve les exercices donnés', () => {
  const p = genererProgramme({ materiel: ['halteres'], nbJours: 3, duree: 45 }, EXERCISES, zero, { P: ['pompes'] });
  expect(p.seances[0].exercices[0]).toBe('pompes');
  expect(p.seances[0].exercices).toHaveLength(4);
});

test('avec du matériel, on préfère les exercices chargés au poids du corps', () => {
  for (let i = 0; i < 10; i++) {
    const p = genererProgramme({ materiel: ['halteres', 'banc'], nbJours: 3, duree: 45 });
    for (const s of p.seances) {
      for (const id of s.exercices) {
        const e = parId.get(id);
        const chargesDispo = EXERCISES.some((x) => x.muscle === e.muscle && x.materiel.includes('halteres') && isFaisable(x, new Set(['halteres', 'banc'])));
        if (chargesDispo && e.muscle !== 'abdos') expect(e.materiel, `${s.cle} ${id}`).not.toEqual(['corps']);
      }
    }
  }
});
