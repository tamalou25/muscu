const CLE = 'muscu.v1';
const REGLAGES_DEFAUT = { repos: 90 };

function vide() {
  return { version: 1, materiel: null, seances: [], reglages: { ...REGLAGES_DEFAUT }, brouillon: null };
}

function seanceValide(s) {
  return s && typeof s.id === 'string' && typeof s.date === 'string' && Array.isArray(s.exercices) &&
    s.exercices.every((x) => x && typeof x.exId === 'string' && Array.isArray(x.series) &&
      x.series.every((r) => r && typeof r.poids === 'number' && r.poids >= 0 && Number.isInteger(r.reps) && r.reps >= 1));
}

/** Renvoie un message d'erreur, ou null si l'objet est une sauvegarde valide. */
function erreurFormat(d) {
  if (!d || typeof d !== 'object') return 'Fichier vide ou illisible.';
  if (d.version !== 1) return "Ce fichier n'est pas une sauvegarde de cette appli.";
  if (!Array.isArray(d.materiel) || !d.materiel.every((m) => typeof m === 'string')) return 'Liste de matériel invalide.';
  if (!Array.isArray(d.seances) || !d.seances.every(seanceValide)) return 'Séances invalides.';
  return null;
}

export function creerStore(backend = globalThis.localStorage) {
  function lire() {
    const brut = backend.getItem(CLE);
    if (!brut) return vide();
    try {
      return { ...vide(), ...JSON.parse(brut) };
    } catch {
      backend.setItem(CLE + '.corrompu', brut); // on garde une copie, au cas où
      return vide();
    }
  }
  function ecrire(modif) {
    const d = lire();
    modif(d);
    backend.setItem(CLE, JSON.stringify(d));
  }

  return {
    estConfigure: () => Array.isArray(lire().materiel),
    getMateriel: () => lire().materiel ?? [],
    setMateriel: (arr) => ecrire((d) => { d.materiel = [...arr]; }),
    getSeances: () => lire().seances,
    ajouterSeance: (s) => ecrire((d) => { d.seances.push(s); }),
    supprimerSeance: (id) => ecrire((d) => { d.seances = d.seances.filter((s) => s.id !== id); }),
    getReglages: () => ({ ...REGLAGES_DEFAUT, ...lire().reglages }),
    setReglages: (r) => ecrire((d) => { d.reglages = { ...REGLAGES_DEFAUT, ...d.reglages, ...r }; }),
    getBrouillon: () => lire().brouillon ?? null,
    setBrouillon: (b) => ecrire((d) => { d.brouillon = b; }),
    effacerTout: () => backend.setItem(CLE, JSON.stringify(vide())),
    exporter: () => {
      const { materiel, seances, reglages } = lire();
      return JSON.stringify({ version: 1, materiel: materiel ?? [], seances, reglages }, null, 2);
    },
    importer: (json) => {
      let d;
      try { d = JSON.parse(json); } catch { return { ok: false, erreur: "Le fichier n'est pas du JSON valide." }; }
      const err = erreurFormat(d);
      if (err) return { ok: false, erreur: err };
      ecrire((cur) => {
        cur.materiel = d.materiel;
        cur.seances = d.seances;
        cur.reglages = { ...REGLAGES_DEFAUT, ...(d.reglages || {}) };
      });
      return { ok: true };
    },
  };
}
