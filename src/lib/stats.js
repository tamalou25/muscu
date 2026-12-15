// Calculs pour les écrans Progrès et Fiche (fonctions pures).
import { modeReps, e1rmExo, seancesDe, exoDans, record } from './moteur/e1rm.js';
import { MUSCLES } from '../data/referentiel.js';

const lundiDe = (date) => {
  const l = new Date(date);
  l.setHours(0, 0, 0, 0);
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
  return l;
};

const volumeSeance = (s) => s.exercices.reduce((t, x) => t + x.series.reduce((u, r) => u + r.poids * r.reps, 0), 0);

/** Volume (kg × reps) des `n` dernières semaines (lundi → dimanche), la plus ancienne d'abord. */
export function volumeParSemaine(seances, maintenant = new Date(), n = 8) {
  const courant = lundiDe(maintenant);
  const semaines = Array.from({ length: n }, (_, i) => {
    const debut = new Date(courant);
    debut.setDate(debut.getDate() - 7 * (n - 1 - i));
    return { debut, volume: 0, seances: 0 };
  });
  for (const s of seances) {
    const l = lundiDe(s.date).getTime();
    const w = semaines.find((x) => x.debut.getTime() === l);
    if (w) { w.volume += volumeSeance(s); w.seances += 1; }
  }
  return semaines;
}

/** Points de la courbe d'un exercice : max estimé (kg) ou reps max (poids du corps), du plus ancien au plus récent. */
export function pointsCourbe(seances, ex) {
  return seancesDe(seances, ex.id).reverse().map((s) => {
    const x = exoDans(s, ex.id);
    const valeur = modeReps(ex) ? Math.max(...x.series.map((r) => r.reps)) : e1rmExo(x);
    return { date: s.date, valeur };
  }).filter((p) => p.valeur !== null);
}

/** Record de chaque exercice travaillé, le plus récemment travaillé en premier. */
export function listeRecords(seances, parId) {
  const vus = new Map();
  for (const s of [...seances].sort((a, b) => b.date.localeCompare(a.date))) {
    for (const x of s.exercices) if (!vus.has(x.exId) && parId.has(x.exId) && x.series.length) vus.set(x.exId, s.date);
  }
  return [...vus].map(([exId, date]) => {
    const ex = parId.get(exId);
    return { exId, date, valeur: record(seances, exId, ex), enReps: modeReps(ex) };
  }).filter((r) => r.valeur !== null);
}

/** Retire une séance ; renvoie de quoi la remettre (« Annuler »). */
export function supprimerSeance(d, id) {
  const i = d.seances.findIndex((s) => s.id === id);
  if (i < 0) return null;
  const [seance] = d.seances.splice(i, 1);
  return { seance, i };
}

export function restaurerSeance(d, retire) {
  if (!retire || d.seances.some((s) => s.id === retire.seance.id)) return;
  d.seances.splice(Math.min(retire.i, d.seances.length), 0, retire.seance);
}

/**
 * Séries faites par muscle depuis une date (affichage de la silhouette).
 * Muscle principal : 1 par série ; muscles secondaires : 1/2 par série.
 */
export function seriesParMuscle(seances, parId, depuis) {
  const r = Object.fromEntries(MUSCLES.map((m) => [m.key, 0]));
  const t0 = depuis.getTime();
  for (const s of seances) {
    if (new Date(s.date).getTime() < t0) continue;
    for (const x of s.exercices) {
      const ex = parId.get(x.exId);
      if (!ex) continue;
      const n = x.series.length;
      if (ex.muscle in r) r[ex.muscle] += n;
      for (const m of ex.secondaires ?? []) if (m in r) r[m] += n / 2;
    }
  }
  return r;
}

/** Séries par semaine → niveau d'intensité 0 à 5 (repères : 10 à 20 séries par semaine et par muscle). */
export function niveauSeries(n) {
  if (n <= 0) return 0;
  if (n < 4) return 1;
  if (n < 7) return 2;
  if (n < 10) return 3;
  if (n < 15) return 4;
  return 5;
}

export { volumeSeance };

const SEMAINE_MS = 7 * 86400000;
const nbSeries = (s) => s.exercices.reduce((t, x) => t + x.series.length, 0);
const cleJour = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * Semaines d'affilée (lundi → dimanche) avec au moins une séance.
 * La semaine en cours, tant qu'elle est vide, ne casse pas la série.
 */
export function serieSemaines(seances, maintenant = new Date()) {
  const lundis = new Set();
  for (const s of seances) {
    const t = new Date(s.date);
    if (t <= maintenant) lundis.add(lundiDe(t).getTime());
  }
  const courant = lundiDe(maintenant);
  const cetteSemaine = lundis.has(courant.getTime());
  // Semaines comparées par date (et non en millisecondes) : robuste aux changements d'heure
  const precedente = (l) => { const p = new Date(l); p.setDate(p.getDate() - 7); return p; };
  let actuelle = 0;
  for (let l = cetteSemaine ? courant : precedente(courant); lundis.has(l.getTime()); l = precedente(l)) actuelle++;
  const tries = [...lundis].sort((a, b) => a - b);
  let record = 0, suite = 0;
  tries.forEach((l, i) => {
    suite = i && Math.round((l - tries[i - 1]) / SEMAINE_MS) === 1 ? suite + 1 : 1;
    record = Math.max(record, suite);
  });
  return { actuelle, record, cetteSemaine };
}

/** Séries faites dans la journée → niveau d'intensité 0 à 4 (calendrier de l'année). */
export function niveauJour(n) {
  if (n <= 0) return 0;
  if (n < 10) return 1;
  if (n < 18) return 2;
  if (n < 26) return 3;
  return 4;
}

/** Les 12 derniers mois jour par jour (le plus ancien d'abord) : séries, séances et niveau de chaque jour. */
export function calendrierAnnee(seances, maintenant = new Date()) {
  const parJour = new Map();
  for (const s of seances) {
    const t = new Date(s.date);
    if (t > maintenant) continue;
    const j = parJour.get(cleJour(t)) ?? { series: 0, seances: [] };
    j.series += nbSeries(s);
    j.seances.push(s.id);
    parJour.set(cleJour(t), j);
  }
  const auj = cleJour(maintenant);
  let totalSeances = 0, joursActifs = 0;
  const mois = Array.from({ length: 12 }, (_, i) => {
    const premier = new Date(maintenant.getFullYear(), maintenant.getMonth() - 11 + i, 1);
    const annee = premier.getFullYear(), m = premier.getMonth();
    const nb = new Date(annee, m + 1, 0).getDate();
    const jours = Array.from({ length: nb }, (_, k) => {
      const cle = cleJour(new Date(annee, m, k + 1));
      const j = parJour.get(cle);
      if (j) { totalSeances += j.seances.length; joursActifs++; }
      return {
        jour: k + 1, cle,
        series: j?.series ?? 0,
        seances: j?.seances ?? [],
        niveau: j ? Math.max(1, niveauJour(j.series)) : 0,
        aujourdhui: cle === auj,
        futur: cle > auj,
      };
    });
    return { annee, mois: m, decalage: (premier.getDay() + 6) % 7, jours };
  });
  return { mois, totalSeances, joursActifs };
}
