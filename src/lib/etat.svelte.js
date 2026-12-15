// État partagé de l'interface : les données réactives + une fonction pour les modifier et les sauver.
import { creerStockage } from './stockage.js';

export const stockage = creerStockage();

export const etat = $state({ d: stockage.lire() });

/** Applique `fn(d)` aux données sauvegardées, puis rafraîchit l'interface. Renvoie le résultat de `fn`. */
export function maj(fn) {
  let res;
  stockage.ecrire((d) => { res = fn(d); });
  etat.d = stockage.lire();
  return res;
}

export function recharger() {
  etat.d = stockage.lire();
}
