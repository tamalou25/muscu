// Widgets personnalisables de chaque onglet (affichage seulement).

export const WIDGETS = {
  accueil: [
    { id: 'semaine', nom: 'Ta semaine' },
    { id: 'seance', nom: 'Séance du jour', fixe: true },
    { id: 'chiffres', nom: 'Dernier record et volume' },
    { id: 'corps', nom: 'Muscles travaillés cette semaine' },
    { id: 'programme', nom: 'Le programme' },
  ],
  exercices: [
    { id: 'corps', nom: 'Silhouette à toucher' },
    { id: 'muscles', nom: 'Liste des muscles', fixe: true },
  ],
  progres: [
    { id: 'resume', nom: 'Chiffres clés' },
    { id: 'courbe', nom: 'Courbe de force' },
    { id: 'annee', nom: 'Ton année à la salle' },
    { id: 'corps', nom: 'Muscles travaillés (4 semaines)' },
    { id: 'volume', nom: 'Volume par semaine' },
    { id: 'records', nom: 'Records' },
    { id: 'historique', nom: 'Historique' },
  ],
};

/** Liste [{id, visible}] : ordre enregistré, nouveaux widgets ajoutés à la fin, inconnus retirés, fixes toujours visibles. */
export function normaliser(sauve, catalogue) {
  const connus = new Map(catalogue.map((w) => [w.id, w]));
  const liste = [];
  for (const w of Array.isArray(sauve) ? sauve : []) {
    if (!connus.has(w?.id) || liste.some((x) => x.id === w.id)) continue;
    liste.push({ id: w.id, visible: connus.get(w.id).fixe ? true : w.visible !== false });
  }
  for (const w of catalogue) if (!liste.some((x) => x.id === w.id)) liste.push({ id: w.id, visible: true });
  return liste;
}

/** Monte (delta -1) ou descend (delta +1) un widget. */
export function deplacer(liste, id, delta) {
  const i = liste.findIndex((w) => w.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= liste.length) return liste.map((w) => ({ ...w }));
  const l = liste.map((w) => ({ ...w }));
  [l[i], l[j]] = [l[j], l[i]];
  return l;
}

/** Affiche / masque un widget (sauf s'il est fixe). */
export function basculer(liste, id, catalogue) {
  const fixe = catalogue.find((w) => w.id === id)?.fixe;
  return liste.map((w) => (w.id === id && !fixe ? { ...w, visible: !w.visible } : { ...w }));
}
