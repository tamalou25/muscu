import { test, expect } from 'vitest';
import { epley, e1rmExo, maxCourant, record, modeReps } from '../../src/lib/moteur/e1rm.js';
import { EXERCISES } from '../../src/data/exercises.js';
import { seance } from './aides.js';

const ex = (id) => EXERCISES.find((e) => e.id === id);
const DC = 'developpe-couche-halteres';
// poids p pour 10 reps → e1rm = p × 4/3
const s10 = (j, p, prog) => seance(j, [[DC, [[p, 10]]]], prog);

test('epley', () => {
  expect(epley(20, 12)).toBeCloseTo(28);
  expect(epley(30, 1)).toBeCloseTo(31);
  expect(epley(0, 12)).toBeNull();
  expect(epley(20, 16)).toBeNull();
  expect(epley(20, 0)).toBeNull();
});

test('e1rmExo prend la meilleure série', () => {
  expect(e1rmExo({ series: [{ poids: 20, reps: 12 }, { poids: 22.5, reps: 10 }] })).toBeCloseTo(30);
  expect(e1rmExo({ series: [{ poids: 0, reps: 20 }] })).toBeNull();
});

test('maxCourant : meilleur des 3 dernières séances hors récup', () => {
  const h = [s10(1, 22.5), s10(3, 24), s10(5, 23.25), s10(7, 21.75)]; // 30, 32, 31, 29
  expect(maxCourant(h, DC)).toBeCloseTo(32);
  const avecRecup = [...h, s10(9, 30, { cycle: 1, semaine: 4 })]; // 40 en S4 : ignoré
  expect(maxCourant(avecRecup, DC)).toBeCloseTo(32);
  expect(maxCourant(h.slice(0, 1).concat(h.slice(3)), DC)).toBeCloseTo(30);
});

test('maxCourant : exercice jamais fait', () => {
  expect(maxCourant([s10(1, 20)], 'squat-goblet')).toBeNull();
});

test('maxCourant compte les séances v1 (programme null)', () => {
  expect(maxCourant([s10(1, 22.5, null)], DC)).toBeCloseTo(30);
});

test('modeReps : poids du corps et élastiques', () => {
  expect(modeReps(ex('pompes'))).toBe(true);
  expect(modeReps(ex('ecarte-elastique'))).toBe(true);
  expect(modeReps(ex('developpe-couche-halteres'))).toBe(false);
  expect(modeReps(ex('tractions'))).toBe(true);
  expect(modeReps(ex('extension-lombaires-banc'))).toBe(true);
  expect(modeReps(ex('rowing-haltere-un-bras'))).toBe(false);
});

test('record : e1rm ou meilleures reps', () => {
  const h = [s10(1, 22.5), s10(3, 30, { cycle: 1, semaine: 4 })];
  expect(record(h, DC, ex(DC))).toBeCloseTo(40);
  const p = [seance(1, [['pompes', [[0, 15], [0, 18]]]])];
  expect(record(p, 'pompes', ex('pompes'))).toBe(18);
  expect(record([], DC, ex(DC))).toBeNull();
});

test('e1rmExo : séries toutes au-delà de 15 reps → estimation prudente à 15 reps', () => {
  expect(e1rmExo({ series: [{ poids: 10, reps: 20 }, { poids: 12, reps: 18 }] })).toBeCloseTo(18);
});
