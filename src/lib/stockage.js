import { MATERIEL } from '../data/referentiel.js';

const CLE = 'muscu.v2';
const CLE_V1 = 'muscu.v1';
const MATERIEL_OK = new Set(MATERIEL.map((m) => m.key));

const vide = () => ({ version: 2, profil: null, programme: null, seances: [], brouillon: null, objectifs: [], pesees: [], poidsCible: null });

/** Convertit une sauvegarde v1 (version 1) au format v2. */
function depuisV1(d1) {
  return {
    ...vide(),
    profil: { materiel: d1.materiel ?? [], jours: null, duree: null, repos: d1.reglages?.repos ?? 90 },
    seances: (d1.seances ?? []).map((s) => ({
      id: s.id, date: s.date, type: s.type, programme: null,
      exercices: s.exercices.map((x) => ({ exId: x.exId, test: false, rir: null, series: x.series })),
    })),
  };
}

/* ---------- Validation (import) ---------- */
const dateOk = (d) => typeof d === 'string' && !Number.isNaN(Date.parse(d)) && /^\d{4}-\d{2}-\d{2}T/.test(d);
const serieOk = (r) => r && typeof r.poids === 'number' && r.poids >= 0 && r.poids < 1000 && Number.isInteger(r.reps) && r.reps >= 1 && r.reps < 1000;
const seanceOk = (s) => s && typeof s.id === 'string' && dateOk(s.date) && typeof s.type === 'string' && Array.isArray(s.exercices) &&
  s.exercices.every((x) => x && typeof x.exId === 'string' && Array.isArray(x.series) && x.series.every(serieOk) && [0, 1, 3, null, undefined].includes(x.rir));

function erreurProfil(p) {
  if (p === null) return null;
  if (typeof p !== 'object') return 'Profil invalide.';
  if (!Array.isArray(p.materiel) || !p.materiel.every((m) => MATERIEL_OK.has(m))) return 'Matériel inconnu dans le fichier.';
  if (p.jours !== null && (!Array.isArray(p.jours) || !p.jours.every((j) => Number.isInteger(j) && j >= 0 && j <= 6))) return 'Jours d\'entraînement invalides.';
  if (p.duree !== null && ![30, 45, 60, 75].includes(p.duree)) return 'Durée de séance invalide.';
  if (!(Number.isInteger(p.repos) && p.repos >= 15 && p.repos <= 600)) return 'Temps de repos invalide.';
  if (p.poidsCorps != null && !(typeof p.poidsCorps === 'number' && p.poidsCorps >= 30 && p.poidsCorps <= 250)) return 'Poids de corps invalide.';
  return null;
}

function erreurProgramme(p) {
  if (p === null || p === undefined) return null;
  const ok = typeof p === 'object' && Array.isArray(p.seances) && p.seances.every((s) => typeof s.cle === 'string' && Array.isArray(s.exercices)) &&
    Number.isInteger(p.cycle) && p.cycle >= 1 && [1, 2, 3, 4].includes(p.semaine) && Number.isInteger(p.index) && p.index >= 0 && p.index < p.seances.length && Array.isArray(p.aVarier);
  return ok ? null : 'Programme invalide.';
}

const objectifOk = (o) => o && typeof o.id === 'string' && typeof o.exId === 'string' && typeof o.poids === 'number' && o.poids >= 0 && o.poids < 1000 &&
  Number.isInteger(o.reps) && o.reps >= 1 && o.reps < 1000 && dateOk(o.creeLe);

const kgOk = (n) => typeof n === 'number' && n >= 30 && n <= 250;
const peseeOk = (p) => p && dateOk(p.date) && kgOk(p.kg);

/** Message d'erreur, ou null si la sauvegarde v2 est valide. */
function erreur(d) {
  if (!d || typeof d !== 'object' || d.version !== 2) return 'Ce fichier n\'est pas une sauvegarde de Muscu.';
  if (!Array.isArray(d.seances) || !d.seances.every(seanceOk)) return 'Séances invalides dans le fichier.';
  if (d.objectifs !== undefined && !(Array.isArray(d.objectifs) && d.objectifs.every(objectifOk))) return 'Objectifs invalides dans le fichier.';
  if (d.pesees !== undefined && !(Array.isArray(d.pesees) && d.pesees.every(peseeOk))) return 'Pesées invalides dans le fichier.';
  if (d.poidsCible != null && !kgOk(d.poidsCible)) return 'Poids cible invalide.';
  return erreurProfil(d.profil ?? null) ?? erreurProgramme(d.programme);
}

export function creerStockage(backend = globalThis.localStorage) {
  let persistanceDemandee = false;

  function lire() {
    if (!persistanceDemandee) {
      persistanceDemandee = true;
      globalThis.navigator?.storage?.persist?.().catch?.(() => {});
    }
    const brut = backend.getItem(CLE);
    if (brut) {
      try { return { ...vide(), ...JSON.parse(brut) }; } catch {
        backend.setItem(CLE + '.corrompu', brut);
        return vide();
      }
    }
    const v1 = backend.getItem(CLE_V1);
    if (v1) {
      try {
        const d = depuisV1(JSON.parse(v1));
        backend.setItem(CLE, JSON.stringify(d));
        return d;
      } catch { /* v1 illisible : on part de zéro sans y toucher */ }
    }
    return vide();
  }

  function ecrire(modif) {
    const d = lire();
    modif(d);
    backend.setItem(CLE, JSON.stringify(d));
    return d;
  }

  return {
    lire,
    ecrire,
    effacer: () => backend.setItem(CLE, JSON.stringify(vide())),
    exporter: () => {
      const { brouillon, ...rest } = lire();
      return JSON.stringify(rest, null, 2);
    },
    importer: (json) => {
      let d;
      try { d = JSON.parse(json); } catch { return { ok: false, erreur: 'Le fichier n\'est pas lisible (JSON invalide).' }; }
      if (d && d.version === 1) {
        if (!Array.isArray(d.seances)) return { ok: false, erreur: 'Sauvegarde v1 invalide.' };
        d = depuisV1(d);
      }
      const err = erreur(d);
      if (err) return { ok: false, erreur: err };
      ecrire((cur) => {
        cur.profil = d.profil ?? null;
        cur.programme = d.programme ?? null;
        cur.seances = d.seances;
        cur.objectifs = d.objectifs ?? [];
        cur.pesees = d.pesees ?? [];
        cur.poidsCible = d.poidsCible ?? null;
        cur.brouillon = null;
      });
      return { ok: true };
    },
  };
}
