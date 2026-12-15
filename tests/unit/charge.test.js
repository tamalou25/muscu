import { test, expect } from 'vitest';
import { prescrire, facteurRir, plafond, PHASES } from '../../src/lib/moteur/charge.js';
import { EXERCISES } from '../../src/data/exercises.js';
import { seance } from './aides.js';

const ex = (id) => EXERCISES.find((e) => e.id === id);
const DC = 'developpe-couche-halteres';
const dc = ex(DC);
// 22,5 kg × 10 reps → e1rm 30
const base = (rir = 1, reps = [10, 10, 10]) => [seance(1, [[DC, reps.map((r) => [22.5, r]), { rir }]], { cycle: 1, semaine: 2 })];

test('phases du cycle', () => {
  expect(PHASES).toEqual({ 1: { series: 3, reps: 12, pct: 0.67 }, 2: { series: 3, reps: 10, pct: 0.72 }, 3: { series: 4, reps: 8, pct: 0.77 }, 4: { series: 2, reps: 10, pct: 0.6 } });
});

test('jamais fait → séance test', () => {
  expect(prescrire([], dc, 1).mode).toBe('test');
  expect(prescrire([], ex('pompes'), 1).mode).toBe('test');
});

test('semaine 1 à partir d\'un max de 30', () => {
  expect(prescrire(base(), dc, 1)).toEqual({ mode: 'kg', series: 3, reps: 12, poids: 20, aFond: true });
});

test('semaine 4 : récup, pas de série à fond', () => {
  expect(prescrire(base(), dc, 4)).toEqual({ mode: 'kg', series: 2, reps: 10, poids: 18, aFond: false });
});

test('reps restantes', () => {
  expect(facteurRir({ rir: 3, series: [{ reps: 10 }] }, 10)).toBe(1.05);
  expect(facteurRir({ rir: 1, series: [{ reps: 10 }] }, 10)).toBe(1);
  expect(facteurRir({ rir: 0, series: [{ reps: 10 }, { reps: 10 }] }, 10)).toBe(1);
  expect(facteurRir({ rir: 0, series: [{ reps: 10 }, { reps: 7 }] }, 10)).toBe(0.95);
  expect(facteurRir({ rir: null, series: [] }, 10)).toBe(1);
  expect(prescrire(base(3), dc, 2).poids).toBe(22.5); // 30 × .72 × 1.05 = 22,68
  expect(prescrire(base(0, [10, 8, 7]), dc, 2).poids).toBe(20.5); // 30 × .72 × .95 = 20,52
});

test('reprise après une pause : −10 %', () => {
  expect(prescrire(base(), dc, 2, { reprise: true }).poids).toBe(19.5); // 30 × .72 × .9 = 19,44
});

test('garde-fou : +10 % max sur la plus lourde charge à 8 reps ou plus', () => {
  // série à fond très lourde (60 × 1 rep → e1rm 62) mais 20 kg max pour 8+ reps
  const h = [seance(1, [[DC, [[20, 10], [60, 1]]]])];
  expect(plafond(h, DC)).toBe(22);
  expect(prescrire(h, dc, 1).poids).toBe(22);
});

test('garde-fou sans série de 8 reps : charge la plus lourde', () => {
  const h = [seance(1, [[DC, [[30, 5]]]])];
  expect(plafond(h, DC)).toBe(33);
});

test('variante sans historique : part de l\'ancien exercice × 0,9', () => {
  // l'appelant passe max et charge de l'ancien exercice déjà × 0,9 (30 → 27, 20 → 18)
  const p = prescrire([], dc, 1, { variante: { max: 27, charge: 18 } });
  expect(p.mode).toBe('kg');
  expect(p.poids).toBe(18); // 27 × 0,67 = 18,09 ; plafond 18 × 1,1 = 19,8
});

test('poids du corps : progression en reps, jamais de kg', () => {
  const h = [seance(1, [['pompes', [[0, 15], [0, 14], [0, 12]]]])];
  expect(prescrire(h, ex('pompes'), 1)).toEqual({ mode: 'reps', series: 3, reps: 16, poids: null, aFond: true });
  expect(prescrire(h, ex('pompes'), 4)).toEqual({ mode: 'reps', series: 2, reps: 11, poids: null, aFond: false });
  expect(prescrire(h, ex('pompes'), 2, { reprise: true }).reps).toBe(15);
});

test('mode reps : la semaine de récup ne fait pas baisser le cycle suivant', () => {
  const p = ex('pompes');
  const h = [
    seance(1, [['pompes', [[0, 23]]]], { cycle: 1, semaine: 3 }),
    seance(8, [['pompes', [[0, 16]]]], { cycle: 1, semaine: 4 }),
  ];
  expect(prescrire(h, p, 1).reps).toBe(24);
});
