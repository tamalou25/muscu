import { describe, it, expect } from 'vitest';
import { seance } from './aides.js';
import { PAR_ID } from '../../src/lib/actions.js';
import { REPERES, NIVEAUX, score, niveauxParMuscle, valeurActuelle, lirePoidsCorps } from '../../src/lib/niveaux.js';
import { MUSCLES } from '../../src/data/referentiel.js';

const pour = (liste, m) => liste.find((x) => x.muscle === m);

describe('repères', () => {
  it('chaque exercice existe, sur le bon muscle, avec 4 seuils croissants', () => {
    for (const [m, exos] of Object.entries(REPERES)) {
      expect(MUSCLES.some((x) => x.key === m)).toBe(true);
      for (const [id, s] of Object.entries(exos)) {
        expect(PAR_ID.get(id)?.muscle, id).toBe(m);
        expect(s).toHaveLength(4);
        expect([...s].sort((a, b) => a - b)).toEqual(s);
      }
    }
    expect(NIVEAUX).toHaveLength(5);
  });
});

describe('score', () => {
  const s = [1, 2, 3, 4];
  it('sous le premier seuil : Débutant, avancée proportionnelle', () => { expect(score(0.5, s)).toBe(0.5); });
  it('pile sur un seuil : niveau atteint', () => { expect(score(2, s)).toBe(2); });
  it('au-delà du dernier : Élite (4)', () => { expect(score(9, s)).toBe(4); });
});

describe('niveauxParMuscle', () => {
  const histo = [
    seance(1, [['developpe-couche-halteres', [[30, 1]]], ['tractions', [[0, 13]]]]),
    seance(3, [['developpe-couche-halteres', [[20, 10]]]]),
  ];
  it('en kg : max estimé ÷ poids de corps, meilleure des 3 dernières séances', () => {
    // 30 × 1 → 31 kg ; 20 × 10 → 26,7 kg. 31 / 60 = 0,52 → Intermédiaire (≥ 0,5)
    const p = pour(niveauxParMuscle(histo, PAR_ID, 60), 'pectoraux');
    expect(p.niveau).toBe(2);
    expect(p.exId).toBe('developpe-couche-halteres');
    expect(p.prochain).toEqual({ niveau: 3, valeur: 45 }); // 0,75 × 60
  });
  it('au poids du corps : reps, même sans poids de corps', () => {
    const d = pour(niveauxParMuscle(histo, PAR_ID, null), 'dos');
    expect(d).toMatchObject({ niveau: 2, enReps: true, valeur: 13, prochain: { niveau: 3, valeur: 20 } });
  });
  it('sans poids de corps, les exercices en kg ne comptent pas', () => {
    expect(pour(niveauxParMuscle(histo, PAR_ID, null), 'pectoraux').niveau).toBeNull();
  });
  it('rien de fait : niveau null', () => {
    expect(pour(niveauxParMuscle(histo, PAR_ID, 60), 'quadriceps').niveau).toBeNull();
  });
  it('le meilleur exercice du muscle l’emporte', () => {
    const h = [seance(1, [['pompes', [[0, 75]]], ['developpe-couche-halteres', [[10, 10]]]])];
    expect(pour(niveauxParMuscle(h, PAR_ID, 70), 'pectoraux')).toMatchObject({ niveau: 4, exId: 'pompes', prochain: null });
  });
  it('la semaine de récup ne compte pas', () => {
    const h = [seance(5, [['tractions', [[0, 30]]]], { cycle: 1, semaine: 4 }), seance(1, [['tractions', [[0, 6]]]])];
    expect(valeurActuelle(h, PAR_ID.get('tractions'))).toBe(6);
  });
});

describe('lirePoidsCorps', () => {
  it('accepte la virgule, refuse hors 30–250', () => {
    expect(lirePoidsCorps('62,5')).toBe(62.5);
    expect(lirePoidsCorps('12')).toBeNull();
    expect(lirePoidsCorps('abc')).toBeNull();
  });
});
