import { describe, it, expect } from 'vitest';
import { seriesParMuscle, niveauSeries } from '../../src/lib/stats.js';
import { WIDGETS, normaliser, deplacer, basculer } from '../../src/lib/widgets.js';
import { lirePrefs, ecrirePrefs, PREFS_DEFAUT } from '../../src/lib/prefs.js';

const s = (date, exId, n) => ({ id: date, date, type: 'P', programme: null,
  exercices: [{ exId, test: false, rir: null, series: Array.from({ length: n }, () => ({ poids: 10, reps: 10 })) }] });
const PAR_ID = new Map([
  ['dc', { id: 'dc', muscle: 'pectoraux', secondaires: ['triceps', 'epaules'] }],
  ['curl', { id: 'curl', muscle: 'biceps', secondaires: [] }],
]);

describe('seriesParMuscle', () => {
  const seances = [s('2026-12-14T10:00:00.000Z', 'dc', 3), s('2026-12-15T10:00:00.000Z', 'curl', 4), s('2026-11-01T10:00:00.000Z', 'dc', 9)];
  it('compte une série pour le muscle principal, une demi pour chaque secondaire, depuis la date donnée', () => {
    const r = seriesParMuscle(seances, PAR_ID, new Date('2026-12-08T00:00:00.000Z'));
    expect(r.pectoraux).toBe(3);
    expect(r.triceps).toBe(1.5);
    expect(r.epaules).toBe(1.5);
    expect(r.biceps).toBe(4);
  });
  it('renvoie tous les muscles, à 0 si non travaillés', () => {
    const r = seriesParMuscle([], PAR_ID, new Date(0));
    expect(Object.keys(r)).toHaveLength(12);
    expect(r.mollets).toBe(0);
  });
  it('ignore les exercices inconnus', () => {
    expect(seriesParMuscle([s('2026-12-14T10:00:00.000Z', 'inconnu', 3)], PAR_ID, new Date(0)).pectoraux).toBe(0);
  });
});

describe('niveauSeries (séries par semaine → 0 à 5)', () => {
  it.each([[0, 0], [0.5, 1], [3.5, 1], [4, 2], [6.5, 2], [7, 3], [9.5, 3], [10, 4], [14.5, 4], [15, 5], [40, 5]])('%s séries → niveau %s', (n, niv) => {
    expect(niveauSeries(n)).toBe(niv);
  });
});

describe('widgets', () => {
  const cat = [{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B', fixe: true }, { id: 'c', nom: 'C' }];
  it('sans réglage : ordre du catalogue, tout visible', () => {
    expect(normaliser(undefined, cat)).toEqual([{ id: 'a', visible: true }, { id: 'b', visible: true }, { id: 'c', visible: true }]);
  });
  it('garde l’ordre enregistré, retire les inconnus, force les fixes visibles', () => {
    const sauve = [{ id: 'c', visible: false }, { id: 'zz', visible: true }, { id: 'b', visible: false }, { id: 'a', visible: true }];
    expect(normaliser(sauve, cat)).toEqual([{ id: 'c', visible: false }, { id: 'b', visible: true }, { id: 'a', visible: true }]);
  });
  it('un nouveau widget arrive juste après celui qui le précède dans le catalogue (en tête s’il est le premier)', () => {
    expect(normaliser([{ id: 'c', visible: true }, { id: 'a', visible: false }], cat).map((w) => w.id)).toEqual(['c', 'a', 'b']);
    expect(normaliser([{ id: 'c', visible: true }, { id: 'b', visible: true }], cat).map((w) => w.id)).toEqual(['a', 'c', 'b']);
  });
  it('déplace un widget d’un cran, sans sortir de la liste', () => {
    const l = normaliser(undefined, cat);
    expect(deplacer(l, 'c', -1).map((w) => w.id)).toEqual(['a', 'c', 'b']);
    expect(deplacer(l, 'a', -1).map((w) => w.id)).toEqual(['a', 'b', 'c']);
    expect(deplacer(l, 'c', 1).map((w) => w.id)).toEqual(['a', 'b', 'c']);
  });
  it('masque / affiche, sauf un widget fixe', () => {
    const l = normaliser(undefined, cat);
    expect(basculer(l, 'a', cat).find((w) => w.id === 'a').visible).toBe(false);
    expect(basculer(l, 'b', cat).find((w) => w.id === 'b').visible).toBe(true);
  });
  it('chaque onglet a un catalogue, la séance du jour et la liste des muscles sont fixes', () => {
    expect(Object.keys(WIDGETS)).toEqual(['accueil', 'exercices', 'progres']);
    expect(WIDGETS.accueil.find((w) => w.id === 'seance').fixe).toBe(true);
    expect(WIDGETS.exercices.find((w) => w.id === 'muscles').fixe).toBe(true);
  });
});

describe('préférences d’affichage (séparées des données)', () => {
  const memoire = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
  it('valeurs par défaut si rien d’enregistré ou JSON abîmé', () => {
    const b = memoire();
    expect(lirePrefs(b)).toEqual(PREFS_DEFAUT);
    b.setItem('muscu.ui', '{oups');
    expect(lirePrefs(b)).toEqual(PREFS_DEFAUT);
  });
  it('écrit sous muscu.ui sans toucher muscu.v2', () => {
    const b = memoire();
    b.setItem('muscu.v2', 'DONNEES');
    ecrirePrefs(b, { ...PREFS_DEFAUT, theme: 'sombre' });
    expect(lirePrefs(b).theme).toBe('sombre');
    expect(b.getItem('muscu.v2')).toBe('DONNEES');
  });
  it('conseils pendant le repos : affichés par défaut, masquage gardé', () => {
    const b = memoire();
    expect(lirePrefs(b).conseilsRepos).toBe(true);
    ecrirePrefs(b, { ...PREFS_DEFAUT, conseilsRepos: false });
    expect(lirePrefs(b).conseilsRepos).toBe(false);
    b.setItem('muscu.ui', JSON.stringify({ conseilsRepos: 'oui' }));
    expect(lirePrefs(b).conseilsRepos).toBe(true);
  });
  it('thème inconnu → auto', () => {
    const b = memoire();
    b.setItem('muscu.ui', JSON.stringify({ theme: 'violet' }));
    expect(lirePrefs(b).theme).toBe('auto');
  });
});
