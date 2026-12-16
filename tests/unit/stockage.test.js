import { test, expect } from 'vitest';
import { creerStockage } from '../../src/lib/stockage.js';

function memoire(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
const v1 = { version: 1, materiel: ['halteres'], seances: [{ id: 'a', date: '2026-12-10T18:00:00.000Z', type: 'A', exercices: [{ exId: 'pompes', series: [{ poids: 0, reps: 12 }] }] }], reglages: { repos: 120 }, brouillon: null };
const profil = { materiel: ['halteres'], jours: [0, 2, 4], duree: 45, repos: 90 };

test('vide au départ', () => {
  const d = creerStockage(memoire()).lire();
  expect(d).toEqual({ version: 2, profil: null, programme: null, seances: [], brouillon: null, objectifs: [], pesees: [], poidsCible: null });
});

test('migration v1 → v2, v1 intacte', () => {
  const b = memoire({ 'muscu.v1': JSON.stringify(v1) });
  const d = creerStockage(b).lire();
  expect(d.seances).toHaveLength(1);
  expect(d.seances[0]).toMatchObject({ id: 'a', programme: null, exercices: [{ exId: 'pompes', test: false, rir: null }] });
  expect(d.profil).toEqual({ materiel: ['halteres'], jours: null, duree: null, repos: 120 });
  expect(b.getItem('muscu.v1')).toBe(JSON.stringify(v1));
  expect(JSON.parse(b.getItem('muscu.v2')).version).toBe(2);
});

test('écrire puis relire (brouillon compris)', () => {
  const b = memoire();
  creerStockage(b).ecrire((d) => { d.profil = profil; d.brouillon = { cle: 'P' }; });
  expect(creerStockage(b).lire()).toMatchObject({ profil, brouillon: { cle: 'P' } });
});

test('export puis import', () => {
  const a = creerStockage(memoire({ 'muscu.v1': JSON.stringify(v1) }));
  a.ecrire((d) => { d.profil = profil; });
  const b = creerStockage(memoire());
  expect(b.importer(a.exporter())).toEqual({ ok: true });
  expect(b.lire().seances).toEqual(a.lire().seances);
  expect(b.lire().profil).toEqual(profil);
});

test('import d\'une sauvegarde v1', () => {
  const b = creerStockage(memoire());
  expect(b.importer(JSON.stringify(v1))).toEqual({ ok: true });
  expect(b.lire().seances).toHaveLength(1);
});

test('imports refusés, données intactes', () => {
  const s = creerStockage(memoire());
  s.ecrire((d) => { d.profil = profil; });
  const bad = (modif) => { const d = JSON.parse(s.exporter()); modif(d); return JSON.stringify(d); };
  const cas = [
    'pas du json',
    '{"foo":1}',
    bad((d) => { d.seances = [{ ...v1.seances[0], date: 'hier', programme: null }]; }),
    bad((d) => { d.profil.repos = 0; }),
    bad((d) => { d.profil.materiel = ['laser']; }),
    bad((d) => { d.profil.duree = 50; }),
    bad((d) => { d.profil.jours = [7]; }),
    bad((d) => { d.profil.poidsCorps = 5; }),
    bad((d) => { d.seances = [{ ...v1.seances[0], programme: null, exercices: [{ exId: 'pompes', test: false, rir: null, series: [{ poids: -1, reps: 3 }] }] }]; }),
  ];
  for (const json of cas) {
    const r = s.importer(json);
    expect(r.ok, json.slice(0, 60)).toBe(false);
    expect(typeof r.erreur).toBe('string');
  }
  expect(s.lire().profil).toEqual(profil);
});

test('stockage corrompu : copie de secours et départ vide', () => {
  const b = memoire({ 'muscu.v2': '{cassé' });
  expect(creerStockage(b).lire().seances).toEqual([]);
  expect(b.getItem('muscu.v2.corrompu')).toBe('{cassé');
});

test('import refusé si la position du programme sort des séances', () => {
  const st = creerStockage(memoire());
  const d = { version: 2, profil, seances: [], brouillon: null,
    programme: { decoupage: 3, seances: [{ cle: 'P', nom: 'P', exercices: [] }], cycle: 1, semaine: 1, index: 5, aVarier: [] } };
  expect(st.importer(JSON.stringify(d)).ok).toBe(false);
});

const objectif = { id: 'o1', exId: 'pompes', poids: 0, reps: 20, creeLe: '2026-12-11T18:00:00.000Z' };

test('les objectifs sont dans la sauvegarde (export puis import)', () => {
  const a = creerStockage(memoire({ 'muscu.v1': JSON.stringify(v1) }));
  a.ecrire((d) => { d.profil = profil; d.objectifs = [objectif]; });
  const b = creerStockage(memoire());
  expect(b.importer(a.exporter())).toEqual({ ok: true });
  expect(b.lire().objectifs).toEqual([objectif]);
});

test('import d\'une sauvegarde sans objectifs : liste vide', () => {
  const a = creerStockage(memoire({ 'muscu.v1': JSON.stringify(v1) }));
  a.ecrire((d) => { d.profil = profil; delete d.objectifs; });
  const b = creerStockage(memoire());
  b.ecrire((d) => { d.objectifs = [objectif]; });
  expect(b.importer(a.exporter())).toEqual({ ok: true });
  expect(b.lire().objectifs).toEqual([]);
});

test('import refusé si un objectif est abîmé', () => {
  const a = creerStockage(memoire({ 'muscu.v1': JSON.stringify(v1) }));
  for (const abime of [{ ...objectif, exId: 3 }, { ...objectif, reps: 0 }, { ...objectif, poids: -1 }, { ...objectif, creeLe: 'hier' }, null]) {
    a.ecrire((d) => { d.profil = profil; d.objectifs = [abime]; });
    expect(creerStockage(memoire()).importer(a.exporter())).toEqual({ ok: false, erreur: 'Objectifs invalides dans le fichier.' });
  }
});

// Valeurs fictives
const pesees = [{ date: '2026-12-01T07:00:00.000Z', kg: 70.4 }, { date: '2026-12-03T07:00:00.000Z', kg: 70.8 }];

test('pesées et poids cible dans la sauvegarde (export puis import)', () => {
  const a = creerStockage(memoire({ 'muscu.v1': JSON.stringify(v1) }));
  a.ecrire((d) => { d.profil = { ...profil, poidsCorps: 70.8 }; d.pesees = pesees; d.poidsCible = 74; });
  const b = creerStockage(memoire());
  expect(b.importer(a.exporter())).toEqual({ ok: true });
  expect(b.lire()).toMatchObject({ pesees, poidsCible: 74 });
});

test('ancienne sauvegarde sans pesées : historique vide, pas de cible', () => {
  const b = memoire({ 'muscu.v2': JSON.stringify({ version: 2, profil: { ...profil, poidsCorps: 70 }, programme: null, seances: [] }) });
  expect(creerStockage(b).lire()).toMatchObject({ pesees: [], poidsCible: null, profil: { poidsCorps: 70 } });
  const a = creerStockage(memoire({ 'muscu.v1': JSON.stringify(v1) }));
  a.ecrire((d) => { d.profil = profil; delete d.pesees; delete d.poidsCible; });
  const c = creerStockage(memoire());
  c.ecrire((d) => { d.pesees = pesees; d.poidsCible = 74; });
  expect(c.importer(a.exporter())).toEqual({ ok: true });
  expect(c.lire()).toMatchObject({ pesees: [], poidsCible: null });
});

test('import refusé si une pesée ou la cible est abîmée', () => {
  const a = creerStockage(memoire({ 'muscu.v1': JSON.stringify(v1) }));
  for (const abime of [{ ...pesees[0], kg: 20 }, { ...pesees[0], kg: '70' }, { ...pesees[0], date: 'hier' }, null]) {
    a.ecrire((d) => { d.profil = profil; d.pesees = [abime]; });
    expect(creerStockage(memoire()).importer(a.exporter())).toEqual({ ok: false, erreur: 'Pesées invalides dans le fichier.' });
  }
  a.ecrire((d) => { d.pesees = pesees; d.poidsCible = 400; });
  expect(creerStockage(memoire()).importer(a.exporter())).toEqual({ ok: false, erreur: 'Poids cible invalide.' });
});
