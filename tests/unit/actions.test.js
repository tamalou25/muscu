import { test, expect } from 'vitest';
import * as A from '../../src/lib/actions.js';

const vide = () => ({ version: 2, profil: null, programme: null, seances: [], brouillon: null });
const profil = { materiel: ['halteres'], jours: [0, 2, 4], duree: 45, repos: 90 };
const zero = () => 0;
const lundi = new Date('2026-12-14T17:00:00Z');

/** Remplit le brouillon : chaque exercice validé avec poids/reps donnés. */
function toutFaire(d, poids = '20', reps = '12') {
  for (const x of d.brouillon.exercices) {
    if (x.prescription.mode === 'test') {
      x.series = [{ poids, reps: '9', fait: true, aFond: false }];
    } else {
      for (const s of x.series) Object.assign(s, { poids: s.poids || poids, reps, fait: true });
    }
  }
}

test('configurer : 3 jours → séance du jour Poussée, 4 exercices en test', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  expect(A.estConfigure(d)).toBe(true);
  const j = A.seanceDuJour(d, lundi);
  expect(j.seance.nom).toBe('Poussée');
  expect(j.prescriptions.size).toBe(4);
  expect([...j.prescriptions.values()].every((p) => p.mode === 'test')).toBe(true);
});

test('après la séance test, la séance suivante du même type propose des kg', () => {
  const d = vide();
  A.configurer(d, { ...profil, materiel: ['halteres', 'banc'] }, zero);
  for (let i = 0; i < 3; i++) { // P, T, J
    A.demarrerSeance(d, lundi);
    toutFaire(d);
    expect(A.terminerSeance(d, lundi).ok).toBe(true);
  }
  expect(d.programme).toMatchObject({ semaine: 2, index: 0 });
  const j = A.seanceDuJour(d, lundi);
  const modes = [...j.prescriptions.values()].map((p) => p.mode);
  expect(modes.every((m) => m === 'kg' || m === 'reps')).toBe(true);
});

test('terminer sans série valide : refusé, programme inchangé', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  A.demarrerSeance(d, lundi);
  const r = A.terminerSeance(d, lundi);
  expect(r.ok).toBe(false);
  expect(d.programme.index).toBe(0);
  expect(d.brouillon).not.toBeNull();
});

test('terminer : séance enregistrée et programme avancé', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  A.demarrerSeance(d, lundi);
  toutFaire(d);
  const r = A.terminerSeance(d, lundi);
  expect(r.ok).toBe(true);
  expect(d.seances).toHaveLength(1);
  expect(d.seances[0]).toMatchObject({ type: 'P', programme: { cycle: 1, semaine: 1 } });
  expect(d.seances[0].exercices[0]).toMatchObject({ test: true });
  expect(d.programme.index).toBe(1);
  expect(d.brouillon).toBeNull();
  expect(r.recap.volume).toBeGreaterThan(0);
});

test('reconfigurer garde aVarier et l\'historique, repart en semaine 1', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  d.programme = { ...d.programme, semaine: 3, aVarier: ['pompes'] };
  d.seances.push({ id: 'x', date: lundi.toISOString(), type: 'P', programme: null, exercices: [] });
  A.configurer(d, { ...profil, jours: [0, 1, 3, 5] }, zero);
  expect(d.programme).toMatchObject({ semaine: 1, index: 0, decoupage: 4, aVarier: ['pompes'] });
  expect(d.seances).toHaveLength(1);
});

test('accepter une variante remplace l\'exercice et mémorise le départ', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  const ancien = d.programme.seances[0].exercices[0];
  d.programme.aVarier = [ancien];
  d.seances.push({ id: 'x', date: lundi.toISOString(), type: 'P', programme: null, exercices: [{ exId: ancien, test: false, rir: null, series: [{ poids: 20, reps: 10 }] }] });
  A.accepterVariante(d, 'P', ancien, 'pompes-declinees');
  expect(d.programme.seances[0].exercices[0]).toBe('pompes-declinees');
  expect(d.programme.aVarier).toEqual([]);
});

test('refaire le programme pendant une séance : la 1re séance du nouveau programme n\'est pas sautée', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  A.demarrerSeance(d, lundi);
  toutFaire(d);
  A.configurer(d, profil, zero);
  expect(d.programme.index).toBe(0);
  const r = A.terminerSeance(d, lundi);
  expect(r.ok).toBe(true);
  expect(d.programme.index).toBe(0);
  expect(d.seances).toHaveLength(1);
});

test('terminer : le récap liste les objectifs atteints pendant la séance', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  A.demarrerSeance(d, lundi);
  const exId = d.brouillon.exercices[0].exId;
  const avant = { id: 'deja', exId, poids: 10, reps: 5, creeLe: lundi.toISOString() };
  d.seances.push({ id: 'x', date: '2026-12-01T10:00:00.000Z', type: 'P', programme: null, exercices: [{ exId, test: false, rir: null, series: [{ poids: 10, reps: 5 }] }] });
  d.objectifs = [avant, { id: 'o', exId, poids: 20, reps: 9, creeLe: lundi.toISOString() }, { id: 'trop', exId, poids: 40, reps: 9, creeLe: lundi.toISOString() }];
  toutFaire(d);
  const r = A.terminerSeance(d, lundi);
  expect(r.recap.objectifs).toEqual([{ exId, poids: 20, reps: 9 }]);
});

test('terminer sans objectifs (anciennes données) : liste vide', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  A.demarrerSeance(d, lundi);
  toutFaire(d);
  expect(A.terminerSeance(d, lundi).recap.objectifs).toEqual([]);
});

test('refaire le programme garde le poids de corps', () => {
  const d = vide();
  A.configurer(d, profil, zero);
  d.profil.poidsCorps = 62;
  A.configurer(d, { ...profil, duree: 60 }, zero);
  expect(d.profil.poidsCorps).toBe(62);
});
