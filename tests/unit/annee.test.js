import { describe, it, expect } from 'vitest';
import { serieSemaines, calendrierAnnee, niveauJour } from '../../src/lib/stats.js';

// Dates locales (indépendantes du fuseau de la machine de test)
const le = (a, m, j, h = 10) => new Date(a, m - 1, j, h).toISOString();
let n = 0;
const s = (date, nbSeries = 3) => ({ id: `s${++n}`, date, type: 'P', programme: null,
  exercices: [{ exId: 'dc', test: false, rir: null, series: Array.from({ length: nbSeries }, () => ({ poids: 10, reps: 10 })) }] });

// Mardi 15 décembre 2026 ; la semaine en cours commence le lundi 14
const AUJ = new Date(2026, 11, 15, 18);

describe('serieSemaines (semaines d\'affilée avec au moins une séance)', () => {
  it('aucune séance : série à 0', () => {
    expect(serieSemaines([], AUJ)).toEqual({ actuelle: 0, record: 0, cetteSemaine: false });
  });

  it('compte les semaines consécutives jusqu\'à la semaine en cours', () => {
    const r = serieSemaines([s(le(2026, 12, 14)), s(le(2026, 12, 9)), s(le(2026, 12, 3)), s(le(2026, 11, 25))], AUJ);
    expect(r).toEqual({ actuelle: 4, record: 4, cetteSemaine: true });
  });

  it('plusieurs séances la même semaine comptent pour une semaine', () => {
    const r = serieSemaines([s(le(2026, 12, 14)), s(le(2026, 12, 15, 8)), s(le(2026, 12, 8))], AUJ);
    expect(r.actuelle).toBe(2);
  });

  it('semaine en cours encore vide : la série de la semaine passée tient toujours', () => {
    const r = serieSemaines([s(le(2026, 12, 10)), s(le(2026, 12, 2))], AUJ);
    expect(r).toEqual({ actuelle: 2, record: 2, cetteSemaine: false });
  });

  it('une semaine sans séance casse la série, le record garde la plus longue', () => {
    const vieilles = [s(le(2026, 10, 5)), s(le(2026, 10, 12)), s(le(2026, 10, 19))];
    const r = serieSemaines([...vieilles, s(le(2026, 12, 1)), s(le(2026, 12, 14))], AUJ);
    expect(r).toEqual({ actuelle: 1, record: 3, cetteSemaine: true });
  });

  it('dernière séance il y a deux semaines : série actuelle à 0', () => {
    const r = serieSemaines([s(le(2026, 11, 30))], AUJ);
    expect(r.actuelle).toBe(0);
    expect(r.record).toBe(1);
  });

  it('dimanche soir reste dans la semaine du lundi précédent', () => {
    const r = serieSemaines([s(le(2026, 12, 13, 23)), s(le(2026, 12, 7, 0))], AUJ);
    expect(r).toEqual({ actuelle: 1, record: 1, cetteSemaine: false });
  });

  it('ignore une séance datée dans le futur', () => {
    expect(serieSemaines([s(le(2026, 12, 22))], AUJ).actuelle).toBe(0);
  });
});

describe('niveauJour (séries dans la journée → 0 à 4)', () => {
  it.each([[0, 0], [1, 1], [9, 1], [10, 2], [17, 2], [18, 3], [25, 3], [26, 4], [60, 4]])('%s séries → niveau %s', (x, niv) => {
    expect(niveauJour(x)).toBe(niv);
  });
});

describe('calendrierAnnee (12 derniers mois, jour par jour)', () => {
  it('renvoie 12 mois, du plus ancien au mois en cours', () => {
    const c = calendrierAnnee([], AUJ);
    expect(c.mois).toHaveLength(12);
    expect(c.mois.map((m) => [m.annee, m.mois])).toEqual([
      [2026, 0], [2026, 1], [2026, 2], [2026, 3], [2026, 4], [2026, 5],
      [2026, 6], [2026, 7], [2026, 8], [2026, 9], [2026, 10], [2026, 11],
    ]);
  });

  it('chaque mois a ses jours et le décalage de son 1er jour (lundi = 0)', () => {
    const c = calendrierAnnee([], AUJ);
    const fevrier = c.mois[1];
    expect(fevrier.jours).toHaveLength(28);
    expect(fevrier.decalage).toBe(6); // 1er février 2026 : dimanche
    const dec = c.mois[11];
    expect(dec.jours).toHaveLength(31);
    expect(dec.decalage).toBe(1); // 1er décembre 2026 : mardi
  });

  it('cumule les séries et les séances de chaque jour et en déduit le niveau', () => {
    const a = s(le(2026, 12, 14, 9), 12);
    const b = s(le(2026, 12, 14, 19), 8);
    const c = calendrierAnnee([a, b, s(le(2026, 3, 2), 4)], AUJ);
    const j14 = c.mois[11].jours[13];
    expect(j14).toMatchObject({ jour: 14, series: 20, niveau: 3, seances: [a.id, b.id] });
    expect(c.mois[2].jours[1]).toMatchObject({ series: 4, niveau: 1 });
    expect(c.totalSeances).toBe(3);
    expect(c.joursActifs).toBe(2);
  });

  it('marque aujourd\'hui et les jours à venir', () => {
    const dec = calendrierAnnee([], AUJ).mois[11];
    expect(dec.jours[14].aujourdhui).toBe(true);
    expect(dec.jours[13].futur).toBe(false);
    expect(dec.jours[15].futur).toBe(true);
  });

  it('ignore les séances hors des 12 mois', () => {
    const c = calendrierAnnee([s(le(2025, 12, 31)), s(le(2026, 12, 20))], AUJ);
    expect(c.totalSeances).toBe(0);
  });

  it('une séance sans série compte quand même comme jour actif (niveau 1)', () => {
    const vide = { ...s(le(2026, 12, 1)), exercices: [] };
    const c = calendrierAnnee([vide], AUJ);
    expect(c.mois[11].jours[0].niveau).toBe(1);
    expect(c.joursActifs).toBe(1);
  });

  it('passe correctement d\'une année à l\'autre', () => {
    const c = calendrierAnnee([], new Date(2027, 1, 3));
    expect(c.mois[0]).toMatchObject({ annee: 2026, mois: 2 });
    expect(c.mois[11]).toMatchObject({ annee: 2027, mois: 1 });
  });
});
