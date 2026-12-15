/** Respect de « réduire les animations » (prefers-reduced-motion) pour les transitions Svelte. */
export function mouvementReduit() {
  return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Durée d'une transition en ms : 0 si l'utilisateur a demandé moins de mouvement. */
export function duree(ms) {
  return mouvementReduit() ? 0 : ms;
}
