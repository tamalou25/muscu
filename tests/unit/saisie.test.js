import { test } from 'vitest';
import assert from 'node:assert/strict';
import { parsePoids, parseReps } from '../../src/lib/saisie.js';

test('parsePoids accepte la virgule et arrondit à 0,5', () => {
  assert.equal(parsePoids('22,5'), 22.5);
  assert.equal(parsePoids(' 20 '), 20);
  assert.equal(parsePoids('0'), 0);
  assert.equal(parsePoids('17,3'), 17.5);
});

test('parsePoids refuse vide, négatif, texte', () => {
  for (const v of ['', '-5', 'abc', '12kg', undefined, null]) assert.equal(parsePoids(v), null, String(v));
});

test('parseReps : entier ≥ 1', () => {
  assert.equal(parseReps('10'), 10);
  for (const v of ['0', '8.5', '', '-3']) assert.equal(parseReps(v), null, v);
});
