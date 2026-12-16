import { describe, it, expect } from 'vitest';
import { complet, prochaineEtape } from '../../src/lib/repos.js';
import { urlVideo } from '../../src/lib/format.js';
import { EXERCISES } from '../../src/data/exercises.js';

const PAR_ID = new Map([
  ['dc', { id: 'dc', nom: 'Développé couché haltères', consignes: ['a', 'b', 'c'], image: 'Dumbbell_Bench_Press' }],
  ['curl', { id: 'curl', nom: 'Curl haltères', consignes: ['d'], image: null }],
]);
const serie = (fait) => ({ poids: '20', reps: '10', fait, aFond: false });
const normal = (exId, faites, total = 3) => ({
  exId, prescription: { mode: 'charge' }, rir: null,
  series: Array.from({ length: total }, (_, k) => serie(k < faites)),
});
const test = (exId, faites, fini = false) => ({
  exId, prescription: { mode: 'test' }, testFini: fini,
  series: [...Array.from({ length: faites }, () => serie(true)), ...(fini ? [] : [serie(false)])],
});
const brouillon = (exercices, actif = 0) => ({ exercices, actif });

describe('complet', () => {
  it('exercice normal : toutes ses séries validées', () => {
    expect(complet(normal('dc', 2))).toBe(false);
    expect(complet(normal('dc', 3))).toBe(true);
    expect(complet(normal('dc', 0, 0))).toBe(false);
  });
  it('séance test : terminée quand le test est fini', () => {
    expect(complet(test('dc', 2))).toBe(false);
    expect(complet(test('dc', 3, true))).toBe(true);
  });
});

describe('prochaineEtape (ce qui vient après le repos)', () => {
  it('même exercice : la série suivante', () => {
    const r = prochaineEtape(brouillon([normal('dc', 1), normal('curl', 0)]), PAR_ID);
    expect(r.ex.id).toBe('dc');
    expect(r.libelle).toBe('Série 2 sur 3');
  });
  it('exercice actif fini (question des reps restantes en cours) : le prochain exercice pas fini', () => {
    const r = prochaineEtape(brouillon([normal('dc', 3), normal('curl', 0)]), PAR_ID);
    expect(r.ex.id).toBe('curl');
    expect(r.libelle).toBe('Série 1 sur 3');
  });
  it('repart du début si les exercices suivants sont faits', () => {
    const r = prochaineEtape(brouillon([normal('dc', 2), normal('curl', 3)], 1), PAR_ID);
    expect(r.ex.id).toBe('dc');
  });
  it('séance test : numéro de la série', () => {
    expect(prochaineEtape(brouillon([test('dc', 2)]), PAR_ID).libelle).toBe('Séance test, série 3');
  });
  it('rien quand tout est fait, sans brouillon ou exercice inconnu', () => {
    expect(prochaineEtape(brouillon([normal('dc', 3)], 1), PAR_ID)).toBeNull();
    expect(prochaineEtape(null, PAR_ID)).toBeNull();
    expect(prochaineEtape(brouillon([normal('inconnu', 0)]), PAR_ID)).toBeNull();
  });
});

describe('urlVideo', () => {
  it('recherche YouTube du nom de l’exercice, encodée', () => {
    expect(urlVideo('Développé couché haltères'))
      .toBe('https://www.youtube.com/results?search_query=D%C3%A9velopp%C3%A9%20couch%C3%A9%20halt%C3%A8res%20technique');
  });
});

it('chaque exercice a au moins une consigne à montrer pendant le repos', () => {
  for (const e of EXERCISES) expect(e.consignes.length, e.id).toBeGreaterThan(0);
});
