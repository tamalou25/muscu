import { describe, it, expect, afterEach } from 'vitest';
import { duree, mouvementReduit } from '../../src/lib/mouvement.js';

const avec = (reduit) => { globalThis.matchMedia = (q) => ({ matches: reduit && q.includes('reduce'), media: q }); };
afterEach(() => { delete globalThis.matchMedia; });

describe('mouvement', () => {
  it('garde la durée quand le mouvement n’est pas réduit', () => {
    avec(false);
    expect(mouvementReduit()).toBe(false);
    expect(duree(240)).toBe(240);
  });
  it('coupe les animations quand le téléphone demande moins de mouvement', () => {
    avec(true);
    expect(mouvementReduit()).toBe(true);
    expect(duree(240)).toBe(0);
  });
  it('fonctionne sans matchMedia (tests, vieux navigateurs)', () => {
    expect(duree(160)).toBe(160);
  });
});
