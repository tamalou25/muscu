// Poids de corps : pesées datées, moyenne glissante sur 7 jours, rythme et écart au poids cible (fonctions pures).
import { nombre } from './format.js';

const JOUR = 86400000;

/** Numéro du jour (heure locale), sans effet des changements d'heure. */
export function numeroJour(date) {
  const t = new Date(date);
  return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / JOUR;
}

const triees = (pesees) => [...(pesees ?? [])].sort((a, b) => a.date.localeCompare(b.date));

/**
 * Note la pesée du jour (une seule par jour : la nouvelle remplace l'ancienne) et met à jour
 * le poids de corps courant, utilisé par les niveaux de force. Renvoie { remplacee, avant } (« Annuler »).
 */
export function noterPesee(d, kg, maintenant = new Date()) {
  const avant = { pesees: structuredClone(d.pesees ?? []), poidsCorps: d.profil?.poidsCorps ?? null };
  const jour = numeroJour(maintenant);
  const autres = (d.pesees ?? []).filter((p) => numeroJour(p.date) !== jour);
  d.pesees = triees([...autres, { date: maintenant.toISOString(), kg }]);
  if (d.profil) d.profil.poidsCorps = d.pesees.at(-1).kg;
  return { remplacee: autres.length < avant.pesees.length, avant };
}

export function annulerPesee(d, avant) {
  if (!avant) return;
  d.pesees = avant.pesees;
  if (d.profil) d.profil.poidsCorps = avant.poidsCorps;
}

/** Poids cible en kg, ou null pour le retirer. */
export function fixerCible(d, kg) {
  d.poidsCible = kg ?? null;
}

/** Pesées triées, chacune avec la moyenne des pesées des 7 derniers jours (jour même compris). */
export function tendance(pesees) {
  const t = triees(pesees);
  const jours = t.map((p) => numeroJour(p.date));
  return t.map((p, i) => {
    let somme = 0;
    let n = 0;
    for (let j = i; j >= 0 && jours[i] - jours[j] < 7; j--) { somme += t[j].kg; n++; }
    return { date: p.date, kg: p.kg, moyenne: somme / n };
  });
}

/** Points des `jours` derniers jours ; au moins les 2 derniers, pour tracer une courbe. */
export function pointsPeriode(points, jours, maintenant = new Date()) {
  const limite = numeroJour(maintenant) - jours;
  const pts = points.filter((p) => numeroJour(p.date) >= limite);
  return pts.length >= 2 ? pts : points.slice(-2);
}

/** Rythme en kg par semaine : pente des pesées des 4 dernières semaines (au moins 4, sur au moins 14 jours), ou null. */
export function rythme(pesees, maintenant = new Date()) {
  const auj = numeroJour(maintenant);
  const pts = (pesees ?? []).map((p) => ({ x: numeroJour(p.date), y: p.kg })).filter((p) => auj - p.x < 28 && p.x <= auj);
  if (pts.length < 4) return null;
  const xs = pts.map((p) => p.x);
  if (Math.max(...xs) - Math.min(...xs) < 14) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / pts.length;
  const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  const pente = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return pente * 7;
}

/**
 * Écart entre le poids actuel (moyenne sur 7 jours) et la cible, et date estimée au rythme actuel.
 * → null sans cible | { reste (kg, signé), atteinte, date: Date | null, lointain (plus de 2 ans) }
 */
export function versCible(actuel, cible, rythmeSemaine, maintenant = new Date()) {
  if (!(cible > 0) || actuel === null || actuel === undefined) return null;
  const reste = Math.round((cible - actuel) * 10) / 10;
  if (Math.abs(reste) < 0.3) return { reste: 0, atteinte: true, date: null, lointain: false };
  let date = null;
  let lointain = false;
  if (rythmeSemaine !== null && Math.abs(rythmeSemaine) >= 0.05 && Math.sign(rythmeSemaine) === Math.sign(reste)) {
    const semaines = reste / rythmeSemaine;
    if (semaines > 104) lointain = true;
    else date = new Date(maintenant.getTime() + Math.round(semaines * 7) * JOUR);
  }
  return { reste, atteinte: false, date, lointain };
}

/** « 9 jours », « 4 semaines », « 3 mois ». */
export function texteDuree(jours) {
  if (jours < 14) return `${jours} jour${jours > 1 ? 's' : ''}`;
  if (jours < 63) return `${Math.round(jours / 7)} semaines`;
  return `${Math.round(jours / 30.4)} mois`;
}

/** Écart signé, à la française : « +1,3 », « −0,4 », « 0 ». */
export function signe(n) {
  const r = Math.round(n * 10) / 10;
  if (r === 0) return '0';
  return `${r > 0 ? '+' : '−'}${nombre(Math.abs(r))}`;
}
