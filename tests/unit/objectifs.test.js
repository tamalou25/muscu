import { describe, it, expect } from 'vitest';
import { seance } from './aides.js';
import { PAR_ID } from '../../src/lib/actions.js';
import {
  serieRecord, atteintLe, progression, estimation, erreurObjectif, objectifsDeSerie,
  ajouterObjectif, modifierObjectif, supprimerObjectif, restaurerObjectif,
} from '../../src/lib/objectifs.js';

const DC = PAR_ID.get('developpe-couche-halteres'); // en kg
const POMPES = PAR_ID.get('pompes'); // poids du corps : en reps
const jourJ = (j) => new Date(Date.UTC(2026, 11, j));
const obj = (exId, poids, reps, id = 'o1') => ({ id, exId, poids, reps, creeLe: jourJ(1).toISOString() });

describe('serieRecord : record battu pendant la séance', () => {
  const histo = [seance(1, [[DC.id, [[20, 10], [20, 8]]]])]; // record : 20 × 10 → 26,7 kg estimés

  it('sans historique : jamais de record (première fois)', () => {
    expect(serieRecord([], DC, [{ poids: 30, reps: 10 }])).toBe(-1);
  });
  it('une série qui égale le record n’est pas un record', () => {
    expect(serieRecord(histo, DC, [{ poids: 20, reps: 10 }])).toBe(-1);
  });
  it('une série qui bat le record de l’historique est repérée', () => {
    expect(serieRecord(histo, DC, [{ poids: 20, reps: 9 }, { poids: 22, reps: 10 }])).toBe(1);
  });
  it('les séries non validées (null) sont ignorées', () => {
    expect(serieRecord(histo, DC, [null, { poids: 22, reps: 10 }, null])).toBe(1);
  });
  it('si plusieurs séries battent le record, c’est la meilleure qui compte', () => {
    expect(serieRecord(histo, DC, [{ poids: 24, reps: 10 }, { poids: 22, reps: 10 }])).toBe(0);
  });
  it('poids du corps : on compare les reps', () => {
    const h = [seance(1, [[POMPES.id, [[0, 15]]]])];
    expect(serieRecord(h, POMPES, [{ poids: 0, reps: 15 }])).toBe(-1);
    expect(serieRecord(h, POMPES, [{ poids: 0, reps: 16 }])).toBe(0);
  });
  it('au-delà de 15 reps, le max estimé est plafonné à 15 reps', () => {
    const h = [seance(1, [[DC.id, [[20, 15]]]])];
    expect(serieRecord(h, DC, [{ poids: 20, reps: 20 }])).toBe(-1);
  });
});

describe('atteintLe : première séance qui atteint l’objectif', () => {
  const s1 = seance(1, [[DC.id, [[20, 10]]]]);
  const s2 = seance(8, [[DC.id, [[24, 8], [24, 7]]]]);
  const s3 = seance(15, [[DC.id, [[25, 9]]]]);

  it('atteint quand une série a au moins le poids et au moins les reps', () => {
    expect(atteintLe([s3, s1, s2], obj(DC.id, 24, 8))).toBe(s2.date);
  });
  it('plus lourd mais moins de reps : pas atteint', () => {
    expect(atteintLe([s1, s2], obj(DC.id, 22, 9))).toBeNull();
  });
  it('un autre exercice ne compte pas', () => {
    expect(atteintLe([seance(1, [[POMPES.id, [[0, 30]]]])], obj(DC.id, 0, 10))).toBeNull();
  });
  it('poids du corps (poids 0) : les reps suffisent', () => {
    expect(atteintLe([seance(2, [[POMPES.id, [[0, 20]]]])], obj(POMPES.id, 0, 20))).not.toBeNull();
  });
});

describe('progression vers l’objectif', () => {
  it('rapport entre la meilleure série et l’objectif (max estimé), avec la meilleure série', () => {
    const s = [seance(1, [[DC.id, [[18, 10]]]]), seance(8, [[DC.id, [[21, 10], [12, 12]]]])];
    const p = progression(s, obj(DC.id, 24, 10), DC);
    expect(p.ratio).toBeCloseTo(21 / 24, 5);
    expect(p.meilleure).toEqual({ poids: 21, reps: 10, date: s[1].date });
  });
  it('plafonnée sous 100 % tant que l’objectif n’est pas atteint', () => {
    const s = [seance(1, [[DC.id, [[30, 5]]]])]; // 35 kg estimés, mais pas 24 × 10
    expect(progression(s, obj(DC.id, 24, 10), DC).ratio).toBeLessThan(1);
  });
  it('100 % une fois atteint', () => {
    const s = [seance(1, [[DC.id, [[24, 10]]]])];
    expect(progression(s, obj(DC.id, 24, 10), DC).ratio).toBe(1);
  });
  it('poids du corps : rapport des reps', () => {
    const s = [seance(1, [[POMPES.id, [[0, 15]]]])];
    expect(progression(s, obj(POMPES.id, 0, 20), POMPES).ratio).toBeCloseTo(0.75, 5);
  });
  it('jamais fait : 0, sans meilleure série', () => {
    expect(progression([], obj(DC.id, 24, 10), DC)).toEqual({ ratio: 0, meilleure: null });
  });
});

describe('estimation de la date', () => {
  // 18 → 19,5 → 21 kg × 10 : +2 kg estimés par semaine (2/7 par jour)
  const regulier = () => [
    seance(1, [[DC.id, [[18, 10]]]]), seance(8, [[DC.id, [[19.5, 10]]]]), seance(15, [[DC.id, [[21, 10]]]]),
  ];

  it('au rythme actuel : date estimée par la tendance', () => {
    const e = estimation(regulier(), obj(DC.id, 24, 10), DC, jourJ(15));
    expect(e.type).toBe('date');
    expect(Math.round((e.date - jourJ(15)) / 86400000)).toBe(14);
  });
  it('moins d’une semaine : « proche »', () => {
    expect(estimation(regulier(), obj(DC.id, 22, 10), DC, jourJ(15))).toEqual({ type: 'proche' });
  });
  it('plus d’un an : « lointain »', () => {
    expect(estimation(regulier(), obj(DC.id, 100, 10), DC, jourJ(15))).toEqual({ type: 'lointain' });
  });
  it('moins de 3 séances : inconnu', () => {
    expect(estimation(regulier().slice(1), obj(DC.id, 24, 10), DC, jourJ(15))).toEqual({ type: 'inconnu' });
  });
  it('pas de progression : inconnu', () => {
    const plat = [1, 8, 15].map((j) => seance(j, [[DC.id, [[20, 10]]]]));
    expect(estimation(plat, obj(DC.id, 24, 10), DC, jourJ(15))).toEqual({ type: 'inconnu' });
  });
  it('les semaines de récupération ne cassent pas la tendance', () => {
    const s = [...regulier(), seance(16, [[DC.id, [[12, 10]]]], { cycle: 1, semaine: 4 })];
    expect(estimation(s, obj(DC.id, 24, 10), DC, jourJ(16)).type).toBe('date');
  });
  it('seules les 8 dernières semaines comptent', () => {
    const vieilles = regulier().map((s) => ({ ...s, date: new Date(Date.parse(s.date) - 120 * 86400000).toISOString() }));
    expect(estimation(vieilles, obj(DC.id, 24, 10), DC, jourJ(15))).toEqual({ type: 'inconnu' });
  });
});

describe('créer, modifier, supprimer un objectif', () => {
  it('refuse un poids absent (exercice en kg) ou des reps hors 1–50', () => {
    expect(erreurObjectif([], DC, { poids: null, reps: 8 })).toMatch(/poids/);
    expect(erreurObjectif([], DC, { poids: 0, reps: 8 })).toMatch(/poids/);
    expect(erreurObjectif([], DC, { poids: 30, reps: 0 })).toMatch(/reps/);
    expect(erreurObjectif([], DC, { poids: 30, reps: 51 })).toMatch(/reps/);
    expect(erreurObjectif([], DC, { poids: 30, reps: 8 })).toBeNull();
  });
  it('poids du corps : le poids n’est pas demandé', () => {
    expect(erreurObjectif([], POMPES, { poids: null, reps: 20 })).toBeNull();
  });
  it('refuse un objectif déjà réussi', () => {
    const s = [seance(3, [[DC.id, [[30, 8]]]])];
    expect(erreurObjectif(s, DC, { poids: 28, reps: 8 })).toMatch(/Déjà réussi le 3 déc/);
  });
  it('ajoute (poids 0 pour le poids du corps), modifie, supprime puis restaure', () => {
    const d = { seances: [] };
    const id1 = ajouterObjectif(d, DC, { poids: 30, reps: 8 }, jourJ(2));
    const id2 = ajouterObjectif(d, POMPES, { poids: 12, reps: 25 }, jourJ(2));
    expect(d.objectifs).toEqual([
      { id: id1, exId: DC.id, poids: 30, reps: 8, creeLe: jourJ(2).toISOString() },
      { id: id2, exId: POMPES.id, poids: 0, reps: 25, creeLe: jourJ(2).toISOString() },
    ]);
    modifierObjectif(d, id1, { poids: 32.5, reps: 6 });
    expect(d.objectifs[0]).toMatchObject({ poids: 32.5, reps: 6 });
    const retire = supprimerObjectif(d, id1);
    expect(d.objectifs.map((o) => o.id)).toEqual([id2]);
    restaurerObjectif(d, retire);
    restaurerObjectif(d, retire);
    expect(d.objectifs.map((o) => o.id)).toEqual([id1, id2]);
  });
});

describe('objectifsDeSerie : objectif atteint pendant la séance', () => {
  const o = obj(DC.id, 24, 8);
  it('la série atteint un objectif encore ouvert', () => {
    expect(objectifsDeSerie([o], [], DC.id, [], { poids: 24, reps: 8 })).toEqual([o]);
  });
  it('pas deux fois dans la même séance', () => {
    expect(objectifsDeSerie([o], [], DC.id, [{ poids: 25, reps: 8 }], { poids: 24, reps: 9 })).toEqual([]);
  });
  it('déjà atteint avant la séance : rien', () => {
    expect(objectifsDeSerie([o], [seance(1, [[DC.id, [[24, 8]]]])], DC.id, [], { poids: 24, reps: 8 })).toEqual([]);
  });
  it('autre exercice ou série trop légère : rien', () => {
    expect(objectifsDeSerie([o], [], POMPES.id, [], { poids: 0, reps: 30 })).toEqual([]);
    expect(objectifsDeSerie([o], [], DC.id, [], { poids: 22, reps: 12 })).toEqual([]);
  });
  it('sans objectifs (anciennes données) : rien', () => {
    expect(objectifsDeSerie(undefined, [], DC.id, [], { poids: 24, reps: 8 })).toEqual([]);
  });
});
