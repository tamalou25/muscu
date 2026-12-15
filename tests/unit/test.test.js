import { test, expect } from 'vitest';
import { prochaineSerieTest } from '../../src/lib/moteur/test.js';
import { EXERCISES } from '../../src/data/exercises.js';

const dc = EXERCISES.find((e) => e.id === 'developpe-couche-halteres');
const pompes = EXERCISES.find((e) => e.id === 'pompes');

test('début du test : poids libre', () => {
  expect(prochaineSerieTest([], dc)).toEqual({ poids: null, fin: false });
});

test('montée : +20 % si ≥ 13 reps, +10 % entre 10 et 12', () => {
  expect(prochaineSerieTest([{ poids: 10, reps: 15 }], dc)).toEqual({ poids: 12, fin: false });
  expect(prochaineSerieTest([{ poids: 10, reps: 15 }, { poids: 12, reps: 11 }], dc)).toEqual({ poids: 13, fin: false });
});

test('fin : moins de 10 reps ou 5 séries', () => {
  expect(prochaineSerieTest([{ poids: 20, reps: 8 }], dc).fin).toBe(true);
  expect(prochaineSerieTest(Array.from({ length: 5 }, () => ({ poids: 10, reps: 12 })), dc).fin).toBe(true);
});

test('poids du corps : une seule série au maximum de reps', () => {
  expect(prochaineSerieTest([], pompes)).toEqual({ poids: 0, fin: false });
  expect(prochaineSerieTest([{ poids: 0, reps: 25 }], pompes).fin).toBe(true);
});
