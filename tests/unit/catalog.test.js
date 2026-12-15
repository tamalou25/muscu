import { test } from 'vitest';
import assert from 'node:assert/strict';
import { isFaisable, parMuscle, MUSCLES, MATERIEL } from '../../src/lib/catalog.js';
import { EXERCISES } from '../../src/data/exercises.js';

test('poids du corps toujours faisable, même sans matériel coché', () => {
  assert.equal(isFaisable({ materiel: ['corps'] }, new Set()), true);
});

test('tout le matériel requis doit être disponible', () => {
  assert.equal(isFaisable({ materiel: ['halteres', 'banc'] }, new Set(['halteres'])), false);
  assert.equal(isFaisable({ materiel: ['halteres', 'banc'] }, new Set(['halteres', 'banc'])), true);
});

test('un banc inclinable sert aussi de banc plat', () => {
  assert.equal(isFaisable({ materiel: ['halteres', 'banc'] }, new Set(['halteres', 'banc_incline'])), true);
});

test('sans matériel, seuls les exercices au poids du corps sortent', () => {
  const liste = parMuscle(EXERCISES, 'pectoraux', new Set());
  assert.ok(liste.length >= 3);
  for (const e of liste) assert.deepEqual(e.materiel, ['corps']);
});

test('parMuscle trie par nom et filtre le muscle', () => {
  const liste = parMuscle(EXERCISES, 'dos', new Set(['halteres']));
  assert.ok(liste.every(e => e.muscle === 'dos'));
  const noms = liste.map(e => e.nom);
  assert.deepEqual(noms, [...noms].sort((a, b) => a.localeCompare(b, 'fr')));
});

test('référentiels ré-exportés', () => {
  assert.equal(MUSCLES.length, 12);
  assert.equal(MATERIEL.length, 10);
});
