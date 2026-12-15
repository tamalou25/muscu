import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genererSeance, TEMPLATES } from '../src/generator.js';
import { isFaisable } from '../src/catalog.js';
import { EXERCISES } from '../data/exercises.js';

const parId = new Map(EXERCISES.map(e => [e.id, e]));
const zero = () => 0;

test('modèles A/B/C', () => {
  assert.deepEqual(TEMPLATES.A, ['pectoraux', 'epaules', 'triceps', 'abdos']);
  assert.deepEqual(TEMPLATES.B, ['dos', 'biceps', 'lombaires', 'avant_bras']);
  assert.deepEqual(TEMPLATES.C, ['quadriceps', 'ischios', 'fessiers', 'mollets']);
});

test('séance A : 5 exercices, 2 pour le 1er muscle', () => {
  const s = genererSeance('A', new Set(['halteres', 'banc']), zero);
  assert.equal(s.type, 'A');
  assert.equal(s.exercices.length, 5);
  const muscles = s.exercices.map(x => parId.get(x.exId).muscle);
  assert.deepEqual(muscles, ['pectoraux', 'pectoraux', 'epaules', 'triceps', 'abdos']);
  for (const x of s.exercices) assert.deepEqual({ ...x, exId: 0 }, { exId: 0, series: 3, repsMin: 8, repsMax: 12 });
});

test('pas de doublon et tout est faisable', () => {
  const dispo = new Set(['halteres']);
  for (const t of ['A', 'B', 'C']) {
    for (let i = 0; i < 20; i++) {
      const s = genererSeance(t, dispo);
      const ids = s.exercices.map(x => x.exId);
      assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.ok(isFaisable(parId.get(id), dispo), id);
    }
  }
});

test('muscle sans exercice compatible : ignoré proprement', () => {
  const sansAvantBras = EXERCISES.filter(e => e.muscle !== 'avant_bras');
  const s = genererSeance('B', new Set(), zero, sansAvantBras);
  assert.equal(s.exercices.length, 4);
  assert.ok(s.exercices.every(x => typeof x.exId === 'string'));
});

test('premier muscle avec un seul exercice possible : pas de boucle infinie', () => {
  const unSeul = EXERCISES.filter(e => e.muscle !== 'pectoraux' || e.id === 'pompes');
  const s = genererSeance('A', new Set(), zero, unSeul);
  assert.equal(s.exercices.filter(x => x.exId === 'pompes').length, 1);
});
