// Pendant le repos : ce qui vient ensuite dans la séance (pour les conseils et la vidéo).

/** Un exercice du brouillon est fini : test terminé, ou toutes ses séries validées. */
export function complet(x) {
  return x.prescription.mode === 'test' ? !!x.testFini : x.series.length > 0 && x.series.every((s) => s.fait);
}

/**
 * Prochaine série à faire après le repos : l'exercice actif s'il n'est pas fini,
 * sinon le suivant pas fini (dans l'ordre de la séance, en repartant du début).
 * Renvoie { ex, libelle } ou null.
 */
export function prochaineEtape(brouillon, parId) {
  const liste = brouillon?.exercices ?? [];
  const n = liste.length;
  for (let k = 0; k < n; k++) {
    const x = liste[((brouillon.actif ?? 0) + k) % n];
    if (complet(x)) continue;
    const ex = parId.get(x.exId);
    if (!ex) return null;
    const faites = x.series.filter((s) => s.fait).length;
    const libelle = x.prescription.mode === 'test'
      ? `Séance test, série ${faites + 1}`
      : `Série ${faites + 1} sur ${x.series.length}`;
    return { ex, libelle };
  }
  return null;
}
