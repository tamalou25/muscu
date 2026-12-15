import { test, expect } from 'vitest';
import { avancer, enReprise, stagne, variante, propositionsNouveauCycle } from '../../src/lib/moteur/cycle.js';
import { isFaisable } from '../../src/lib/catalog.js';
import { EXERCISES } from '../../src/data/exercises.js';
import { seance } from './aides.js';

const ex = (id) => EXERCISES.find((e) => e.id === id);
const DC = 'developpe-couche-halteres';
const prog = (n = 3) => ({ decoupage: n, seances: Array.from({ length: n }, (_, i) => ({ cle: `S${i}`, nom: '', exercices: [] })), cycle: 1, semaine: 1, index: 0, aVarier: [] });
// poids p pour 10 reps → e1rm = p × 4/3
const s10 = (j, p, semaine = 1) => seance(j, [[DC, [[p, 10]]]], { cycle: 1, semaine });

test('avancer : séance, semaine, puis nouveau cycle', () => {
  let p = prog(3);
  p = avancer(p);
  expect(p).toMatchObject({ cycle: 1, semaine: 1, index: 1 });
  for (let i = 0; i < 2; i++) p = avancer(p);
  expect(p).toMatchObject({ cycle: 1, semaine: 2, index: 0 });
  for (let i = 0; i < 9; i++) p = avancer(p);
  expect(p).toMatchObject({ cycle: 2, semaine: 1, index: 0 });
});

test('enReprise : plus de 14 jours sans séance', () => {
  const maintenant = new Date(Date.UTC(2026, 11, 20));
  expect(enReprise([seance(5, [])], maintenant)).toBe(true);
  expect(enReprise([seance(10, [])], maintenant)).toBe(false);
  expect(enReprise([], maintenant)).toBe(false);
});

test('stagne : 3 séances sans battre le record', () => {
  const record = s10(1, 23.25); // 31
  expect(stagne([record, s10(3, 22.5), s10(5, 22.5), s10(7, 21.75)], ex(DC))).toBe(true);
  expect(stagne([s10(3, 22.5), s10(5, 24)], ex(DC))).toBe(false);
  expect(stagne([record, s10(3, 22.5), s10(5, 24), s10(7, 21.75)], ex(DC))).toBe(false);
});

test('stagne : la semaine de récup ne compte pas', () => {
  const h = [s10(1, 23.25), s10(3, 22.5), s10(5, 15, 4), s10(7, 22.5)];
  expect(stagne(h, ex(DC))).toBe(false);
});

test('stagne : plus de 20 reps au poids du corps', () => {
  expect(stagne([seance(1, [['pompes', [[0, 21]]]])], ex('pompes'))).toBe(true);
  expect(stagne([seance(1, [['pompes', [[0, 18]]]])], ex('pompes'))).toBe(false);
});

test('variante : même muscle, faisable, hors exclus', () => {
  const dispo = new Set(['halteres', 'banc']);
  const exclus = new Set([DC, 'pompes']);
  const v = variante(ex(DC), EXERCISES, dispo, exclus);
  expect(v.muscle).toBe('pectoraux');
  expect(v.id).not.toBe(DC);
  expect(exclus.has(v.id)).toBe(false);
  expect(isFaisable(v, dispo)).toBe(true);
});

test('variante introuvable → null', () => {
  const seul = EXERCISES.filter((e) => e.id === DC);
  expect(variante(ex(DC), seul, new Set(['halteres', 'banc']), new Set())).toBeNull();
});

test('propositions uniquement pour les exercices à varier', () => {
  const p = { ...prog(1), seances: [{ cle: 'P', nom: 'Poussée', exercices: [DC, 'elevations-laterales'] }], aVarier: [DC] };
  const props = propositionsNouveauCycle(p, [], EXERCISES, new Set(['halteres', 'banc']));
  expect(props).toHaveLength(1);
  expect(props[0]).toMatchObject({ cle: 'P', ancien: DC });
  expect(props[0].nouveau).not.toBe(DC);
});
