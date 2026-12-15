import { describe, it, expect } from 'vitest';
import { volumeParSemaine, pointsCourbe, listeRecords, supprimerSeance, restaurerSeance } from '../../src/lib/stats.js';

const s = (id, date, exId, series) => ({ id, date, type: 'P', programme: null, exercices: [{ exId, test: false, rir: null, series }] });
const DC = { id: 'dc', materiel: ['halteres', 'banc'] };
const POMPES = { id: 'pompes', materiel: ['corps'] };

describe('stats', () => {
  it('volumeParSemaine : 8 semaines, de la plus ancienne à la courante (lundi)', () => {
    const maintenant = new Date('2026-12-16T12:00:00'); // mercredi
    const seances = [
      s('a', '2026-12-14T10:00:00.000Z', 'dc', [{ poids: 20, reps: 10 }]),       // cette semaine
      s('b', '2026-12-08T10:00:00.000Z', 'dc', [{ poids: 10, reps: 10 }, { poids: 10, reps: 5 }]), // semaine -1
      s('c', '2026-01-01T10:00:00.000Z', 'dc', [{ poids: 99, reps: 10 }]),       // trop vieux
    ];
    const v = volumeParSemaine(seances, maintenant, 8);
    expect(v).toHaveLength(8);
    expect(v[7].volume).toBe(200);
    expect(v[6].volume).toBe(150);
    expect(v.slice(0, 6).every((x) => x.volume === 0)).toBe(true);
    expect(v[7].debut.getDay()).toBe(1);
  });

  it('pointsCourbe : max estimé par séance en kg, reps max en mode reps, ordre chronologique', () => {
    const seances = [
      s('b', '2026-12-10T10:00:00.000Z', 'dc', [{ poids: 30, reps: 10 }]),
      s('a', '2026-12-01T10:00:00.000Z', 'dc', [{ poids: 30, reps: 0 + 5 }]),
      s('p', '2026-12-02T10:00:00.000Z', 'pompes', [{ poids: 0, reps: 12 }, { poids: 0, reps: 15 }]),
    ];
    expect(pointsCourbe(seances, DC).map((p) => Math.round(p.valeur))).toEqual([35, 40]);
    expect(pointsCourbe(seances, POMPES)).toEqual([{ date: '2026-12-02T10:00:00.000Z', valeur: 15 }]);
  });

  it('listeRecords : un par exercice, le plus récemment travaillé en premier', () => {
    const seances = [
      s('a', '2026-12-01T10:00:00.000Z', 'dc', [{ poids: 30, reps: 10 }]),
      s('b', '2026-12-05T10:00:00.000Z', 'pompes', [{ poids: 0, reps: 20 }]),
    ];
    const r = listeRecords(seances, new Map([['dc', DC], ['pompes', POMPES]]));
    expect(r.map((x) => x.exId)).toEqual(['pompes', 'dc']);
    expect(r[0]).toMatchObject({ valeur: 20, enReps: true });
    expect(r[1].valeur).toBe(40);
  });

  it('supprimerSeance puis restaurerSeance remet la séance à sa place', () => {
    const d = { seances: [s('a', '2026-12-01T10:00:00.000Z', 'dc', []), s('b', '2026-12-02T10:00:00.000Z', 'dc', [])] };
    const retire = supprimerSeance(d, 'a');
    expect(d.seances.map((x) => x.id)).toEqual(['b']);
    restaurerSeance(d, retire);
    expect(d.seances.map((x) => x.id)).toEqual(['a', 'b']);
    restaurerSeance(d, retire); // déjà là : pas de doublon
    expect(d.seances).toHaveLength(2);
  });
});
