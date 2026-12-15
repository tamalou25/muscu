import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePoids, parseReps, suggestion } from '../src/progression.js';

test('parsePoids accepte la virgule et arrondit à 0,5', () => {
  assert.equal(parsePoids('22,5'), 22.5);
  assert.equal(parsePoids('22.5'), 22.5);
  assert.equal(parsePoids(' 20 '), 20);
  assert.equal(parsePoids('0'), 0);
  assert.equal(parsePoids('17,3'), 17.5);
});

test('parsePoids refuse vide, négatif, texte', () => {
  for (const v of ['', '  ', '-5', 'abc', '12kg', undefined, null]) assert.equal(parsePoids(v), null, String(v));
});

test('parseReps : entier ≥ 1', () => {
  assert.equal(parseReps('10'), 10);
  assert.equal(parseReps('0'), null);
  assert.equal(parseReps('8.5'), null);
  assert.equal(parseReps(''), null);
  assert.equal(parseReps('-3'), null);
});

const seance = (date, exId, series) => ({ id: date, date, type: 'A', exercices: [{ exId, series }] });
const s3 = (poids, reps) => reps.map(r => ({ poids, reps: r }));

test('exercice jamais fait : null', () => {
  assert.equal(suggestion([], 'x'), null);
  assert.equal(suggestion([seance('2026-12-01', 'autre', s3(20, [12, 12, 12]))], 'x'), null);
});

test('12 reps partout : +2,5 kg', () => {
  assert.deepEqual(suggestion([seance('2026-12-01', 'x', s3(20, [12, 12, 12]))], 'x'), { poids: 22.5, raison: 'progression' });
});

test('une série sous 12 : même poids', () => {
  assert.deepEqual(suggestion([seance('2026-12-01', 'x', s3(20, [12, 12, 10]))], 'x'), { poids: 20, raison: 'maintien' });
});

test('seule la séance la plus récente compte', () => {
  const h = [
    seance('2026-12-10', 'x', s3(20, [12, 12, 10])),
    seance('2026-12-01', 'x', s3(17.5, [12, 12, 12])),
  ];
  assert.deepEqual(suggestion(h, 'x'), { poids: 20, raison: 'maintien' });
  assert.deepEqual(suggestion([...h].reverse(), 'x'), { poids: 20, raison: 'maintien' });
});

test('poids variable dans la séance : on part du poids le plus lourd', () => {
  const h = [seance('2026-12-01', 'x', [{ poids: 20, reps: 12 }, { poids: 22.5, reps: 12 }, { poids: 22.5, reps: 12 }])];
  assert.deepEqual(suggestion(h, 'x'), { poids: 25, raison: 'progression' });
});

test('poids du corps (0 kg) : pas de charge inventée', () => {
  assert.deepEqual(suggestion([seance('2026-12-01', 'x', s3(0, [12, 12, 12]))], 'x'), { poids: 0, raison: 'progression' });
});
