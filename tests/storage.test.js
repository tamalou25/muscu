import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerStore } from '../src/storage.js';

function memoire() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
const uneSeance = { id: 's1', date: '2026-12-15T18:00:00.000Z', type: 'A', exercices: [{ exId: 'pompes', series: [{ poids: 0, reps: 12 }] }] };

test('store vide', () => {
  const s = creerStore(memoire());
  assert.deepEqual(s.getMateriel(), []);
  assert.deepEqual(s.getSeances(), []);
  assert.equal(s.estConfigure(), false);
  assert.deepEqual(s.getReglages(), { repos: 90 });
  assert.equal(s.getBrouillon(), null);
});

test('matériel, séances, suppression', () => {
  const s = creerStore(memoire());
  s.setMateriel(['halteres']);
  s.ajouterSeance(uneSeance);
  assert.equal(s.estConfigure(), true);
  assert.deepEqual(s.getMateriel(), ['halteres']);
  assert.deepEqual(s.getSeances(), [uneSeance]);
  s.supprimerSeance('s1');
  assert.deepEqual(s.getSeances(), []);
});

test('les données survivent à un nouveau store sur le même stockage', () => {
  const b = memoire();
  creerStore(b).setMateriel(['barre']);
  assert.deepEqual(creerStore(b).getMateriel(), ['barre']);
});

test('séance en cours (brouillon) sauvegardée puis effacée', () => {
  const s = creerStore(memoire());
  s.setBrouillon({ type: 'A', exercices: [] });
  assert.deepEqual(s.getBrouillon(), { type: 'A', exercices: [] });
  s.setBrouillon(null);
  assert.equal(s.getBrouillon(), null);
});

test('export puis import sur un store neuf', () => {
  const a = creerStore(memoire());
  a.setMateriel(['halteres', 'banc']);
  a.ajouterSeance(uneSeance);
  a.setReglages({ repos: 120 });
  const b = creerStore(memoire());
  assert.deepEqual(b.importer(a.exporter()), { ok: true });
  assert.deepEqual(b.getMateriel(), ['halteres', 'banc']);
  assert.deepEqual(b.getSeances(), [uneSeance]);
  assert.deepEqual(b.getReglages(), { repos: 120 });
});

test('import invalide refusé sans toucher aux données', () => {
  const s = creerStore(memoire());
  s.setMateriel(['halteres']);
  s.ajouterSeance(uneSeance);
  for (const bad of ['pas du json', '{"foo":1}', '{"version":1,"materiel":"x","seances":[]}', '{"version":1,"materiel":[],"seances":[{"id":1}]}', 'null']) {
    const r = s.importer(bad);
    assert.equal(r.ok, false, bad);
    assert.equal(typeof r.erreur, 'string');
  }
  assert.deepEqual(s.getMateriel(), ['halteres']);
  assert.deepEqual(s.getSeances(), [uneSeance]);
});

test('stockage corrompu : repart à vide au lieu de planter', () => {
  const b = memoire();
  b.setItem('muscu.v1', '{cassé');
  assert.deepEqual(creerStore(b).getSeances(), []);
  assert.equal(b.getItem('muscu.v1.corrompu'), '{cassé');
});
