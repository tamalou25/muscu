import { test } from 'vitest';
import assert from 'node:assert/strict';
import { EXERCISES } from '../../src/data/exercises.js';
import { MUSCLES, MATERIEL } from '../../src/data/referentiel.js';

const muscleKeys = new Set(MUSCLES.map(m => m.key));
const materielKeys = new Set(MATERIEL.map(m => m.key));

test('les ids sont uniques', () => {
  const ids = EXERCISES.map(e => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('muscles et matériel appartiennent aux référentiels', () => {
  for (const e of EXERCISES) {
    assert.ok(muscleKeys.has(e.muscle), `${e.id}: muscle ${e.muscle}`);
    for (const s of e.secondaires) assert.ok(muscleKeys.has(s), `${e.id}: secondaire ${s}`);
    assert.ok(e.materiel.length >= 1, `${e.id}: matériel vide`);
    for (const m of e.materiel) assert.ok(materielKeys.has(m), `${e.id}: matériel ${m}`);
  }
});

test('champs texte présents', () => {
  for (const e of EXERCISES) {
    assert.ok(e.nom && typeof e.nom === 'string', e.id);
    assert.ok(Array.isArray(e.consignes) && e.consignes.length >= 2, `${e.id}: consignes`);
    assert.ok(e.image === null || typeof e.image === 'string', `${e.id}: image`);
    assert.ok(['maison', 'salle'].includes(e.lieu), `${e.id}: lieu`);
  }
});

test('au moins 85 exercices maison et 45 salle', () => {
  assert.ok(EXERCISES.filter(e => e.lieu === 'maison').length >= 85);
  assert.ok(EXERCISES.filter(e => e.lieu === 'salle').length >= 45);
});

test('au moins 3 exercices au poids du corps par muscle (sauf avant-bras)', () => {
  for (const { key } of MUSCLES) {
    if (key === 'avant_bras') continue;
    const n = EXERCISES.filter(e => e.muscle === key && e.materiel.length === 1 && e.materiel[0] === 'corps').length;
    assert.ok(n >= 3, `${key}: ${n}`);
  }
});

test('photos : au plus 19 exercices sans photo, aucun dossier connu comme vide', () => {
  // Vérifié le 16/12/2026 sur free-exercise-db : ces dossiers n'ont aucune image (404).
  const vides = new Set(['Kettlebell_Overhead_Triceps_Extension', 'Kettlebell_Halo_With_Overhead_Extension']);
  for (const e of EXERCISES) assert.ok(!vides.has(e.image), `${e.id}: photo absente de la source`);
  assert.ok(EXERCISES.filter(e => !e.image).length <= 19);
});
