import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/styles/theme.css', import.meta.url), 'utf8');
const bloc = (re) => Object.fromEntries([...css.match(re)[1].matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const clair = bloc(/:root \{([\s\S]*?)\n\}/);
const sombreForce = bloc(/:root\[data-theme='sombre'\] \{([\s\S]*?)\n\}/);
const sombreAuto = bloc(/:root:not\(\[data-theme='clair'\]\) \{([\s\S]*?)\n  \}/);
const sombre = { ...clair, ...sombreForce };

const lum = (h) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const TEXTE = [
  ['encre', 'fond'], ['encre', 'carte'], ['doux', 'fond'], ['doux', 'carte'], ['doux', 'creux'],
  ['pale', 'fond'], ['pale', 'carte'], ['pale', 'creux'], ['accent', 'carte'], ['accent', 'fond'],
  ['accent', 'accent-doux'], ['accent-fort', 'accent-doux'], ['sur-accent', 'accent'],
  ['sur-inverse', 'inverse'], ['accent-inverse', 'inverse'], ['sur-sombre', 'sombre'],
  ['ok', 'ok-doux'], ['ok', 'carte'], ['record', 'record-doux'], ['record', 'carte'],
  ['danger', 'carte'], ['danger', 'danger-doux'],
  ['sur-heros', 'heros-1'], ['sur-heros', 'heros-2'], ['sur-heros-doux', 'heros-1'], ['sur-heros-doux', 'heros-2'],
  ['heros-2', 'sur-heros'],
];

describe('thème : contrastes WCAG AA du texte', () => {
  for (const [nom, t] of [['clair', clair], ['sombre', sombre]]) {
    for (const [texte, fond] of TEXTE) {
      it(`${nom} : ${texte} sur ${fond} ≥ 4,5:1`, () => {
        expect(t[texte], texte).toBeDefined();
        expect(contraste(t[texte], t[fond])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
  it('le sombre automatique et le sombre forcé ont les mêmes couleurs', () => {
    expect(sombreAuto).toEqual(sombreForce);
  });
});
