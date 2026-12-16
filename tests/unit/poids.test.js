import { describe, it, expect } from 'vitest';
import { numeroJour, noterPesee, annulerPesee, fixerCible, tendance, pointsPeriode, rythme, versCible, texteDuree, signe } from '../../src/lib/poids.js';

// Valeurs fictives. Jour n de décembre 2026, 8 h (heure locale).
const le = (jour, heure = 8) => new Date(2026, 11, jour, heure);
const p = (jour, kg) => ({ date: le(jour).toISOString(), kg });

describe('noterPesee', () => {
  it('ajoute une pesée datée et met à jour le poids de corps des niveaux', () => {
    const d = { profil: { poidsCorps: 70 }, pesees: [] };
    const res = noterPesee(d, 71.2, le(3));
    expect(d.pesees).toEqual([p(3, 71.2)]);
    expect(d.profil.poidsCorps).toBe(71.2);
    expect(res.remplacee).toBe(false);
  });
  it('une seule pesée par jour : la nouvelle remplace celle du même jour', () => {
    const d = { profil: { poidsCorps: 70 }, pesees: [p(2, 70), p(3, 71)] };
    const res = noterPesee(d, 70.6, le(3, 21));
    expect(d.pesees.map((x) => x.kg)).toEqual([70, 70.6]);
    expect(res.remplacee).toBe(true);
  });
  it('pesées gardées dans l’ordre des dates, même pour une sauvegarde sans pesées', () => {
    const d = { profil: { poidsCorps: null } };
    noterPesee(d, 70, le(5));
    noterPesee(d, 71, le(6));
    expect(d.pesees.map((x) => x.kg)).toEqual([70, 71]);
    expect(d.profil.poidsCorps).toBe(71);
  });
  it('« Annuler » remet les pesées et le poids de corps d’avant', () => {
    const d = { profil: { poidsCorps: 70 }, pesees: [p(2, 70)] };
    const res = noterPesee(d, 74, le(3));
    annulerPesee(d, res.avant);
    expect(d.pesees).toEqual([p(2, 70)]);
    expect(d.profil.poidsCorps).toBe(70);
  });
});

describe('fixerCible', () => {
  it('enregistre ou retire le poids cible', () => {
    const d = {};
    fixerCible(d, 75);
    expect(d.poidsCible).toBe(75);
    fixerCible(d, null);
    expect(d.poidsCible).toBeNull();
  });
});

describe('tendance (moyenne glissante sur 7 jours)', () => {
  it('moyenne des pesées des 7 derniers jours, jour même compris', () => {
    const t = tendance([p(1, 70), p(4, 71), p(7, 72), p(8, 73)]);
    expect(t.map((x) => x.moyenne)).toEqual([70, 70.5, 71, 72]); // le 8 : 4, 7, 8 (le 1er est à 7 jours)
    expect(t[3]).toMatchObject({ kg: 73, date: p(8, 0).date });
  });
  it('trie les pesées par date', () => {
    expect(tendance([p(9, 72), p(2, 70)]).map((x) => x.kg)).toEqual([70, 72]);
  });
  it('rien à tracer sans pesée', () => {
    expect(tendance(undefined)).toEqual([]);
  });
});

describe('pointsPeriode', () => {
  const pts = tendance([p(1, 70), p(10, 71), p(20, 72), p(28, 73)]);
  it('garde les pesées de la période', () => {
    expect(pointsPeriode(pts, 10, le(28)).map((x) => x.kg)).toEqual([72, 73]);
    expect(pointsPeriode(pts, Infinity, le(28))).toHaveLength(4);
  });
  it('au moins les 2 dernières pesées pour tracer une courbe', () => {
    expect(pointsPeriode(pts, 3, le(28)).map((x) => x.kg)).toEqual([72, 73]);
  });
});

describe('rythme (kg par semaine, 4 dernières semaines)', () => {
  it('pente des pesées : +0,7 kg en 14 jours → environ +0,36 kg/sem.', () => {
    const r = rythme([p(1, 70), p(5, 70.2), p(10, 70.5), p(15, 70.7)], le(15));
    expect(r).toBeCloseTo(0.36, 2);
  });
  it('trop peu de pesées ou moins de 14 jours : pas de rythme', () => {
    expect(rythme([p(1, 70), p(15, 71)], le(15))).toBeNull();
    expect(rythme([p(5, 70), p(7, 70), p(9, 71), p(11, 71)], le(11))).toBeNull();
  });
  it('ignore les pesées de plus de 4 semaines', () => {
    const vieilles = [p(1, 60), p(2, 60), p(3, 60), p(4, 60)];
    expect(rythme(vieilles, le(31))).toBeNull();
  });
});

describe('versCible', () => {
  it('sans cible : rien', () => {
    expect(versCible(70, null, 0.3, le(1))).toBeNull();
  });
  it('écart restant et date estimée au rythme actuel', () => {
    const v = versCible(72, 74, 0.5, le(1));
    expect(v).toMatchObject({ reste: 2, atteinte: false, lointain: false });
    expect(v.date.toISOString()).toBe(new Date(2026, 11, 29, 8).toISOString()); // 4 semaines
  });
  it('cible en dessous : écart négatif, estimation si le poids baisse', () => {
    expect(versCible(80, 78, -0.5, le(1)).reste).toBe(-2);
    expect(versCible(80, 78, -0.5, le(1)).date).not.toBeNull();
  });
  it('tendance dans l’autre sens, ou trop lente : pas de date', () => {
    expect(versCible(72, 74, -0.2, le(1)).date).toBeNull();
    expect(versCible(72, 74, 0.01, le(1)).date).toBeNull();
    expect(versCible(72, 74, null, le(1)).date).toBeNull();
  });
  it('plus de 2 ans à ce rythme : lointain', () => {
    expect(versCible(60, 80, 0.1, le(1))).toMatchObject({ lointain: true, date: null });
  });
  it('à moins de 0,3 kg : atteinte', () => {
    expect(versCible(73.8, 74, 0.2, le(1))).toMatchObject({ atteinte: true, reste: 0 });
  });
});

describe('textes', () => {
  it('durée lisible', () => {
    expect(texteDuree(1)).toBe('1 jour');
    expect(texteDuree(9)).toBe('9 jours');
    expect(texteDuree(28)).toBe('4 semaines');
    expect(texteDuree(91)).toBe('3 mois');
  });
  it('écart signé à la française', () => {
    expect(signe(1.25)).toBe('+1,3');
    expect(signe(-0.4)).toBe('−0,4');
    expect(signe(0)).toBe('0');
  });
});
