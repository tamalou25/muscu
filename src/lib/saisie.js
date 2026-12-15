/** "22,5" → 22.5 ; arrondi à 0,5 kg ; null si vide, négatif ou pas un nombre. */
export function parsePoids(str) {
  if (str == null) return null;
  const s = String(str).trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return Math.round(Number(s) * 2) / 2;
}

/** Entier ≥ 1, sinon null. */
export function parseReps(str) {
  if (str == null) return null;
  const s = String(str).trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 ? n : null;
}

