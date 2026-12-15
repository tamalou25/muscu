<script>
  import { mouvementReduit } from '../lib/mouvement.js';
  /** Petite pluie de confettis (rien si « réduire les animations »). */
  const COULEURS = ['var(--accent)', 'var(--accent-clair)', 'var(--ok)', 'var(--record)', 'var(--niv-3)'];
  const morceaux = mouvementReduit() ? [] : Array.from({ length: 34 }, (_, i) => ({
    x: (Math.random() * 2 - 1) * 170,
    y: 260 + Math.random() * 260,
    r: Math.round(Math.random() * 720 - 360),
    d: 900 + Math.random() * 900,
    retard: Math.random() * 160,
    c: COULEURS[i % COULEURS.length],
    rond: i % 3 === 0,
  }));
  let visible = $state(true);
  $effect(() => { const t = setTimeout(() => (visible = false), 2200); return () => clearTimeout(t); });
</script>

{#if visible && morceaux.length}
  <div class="pluie" aria-hidden="true">
    {#each morceaux as m}
      <span class:rond={m.rond} style="--x:{m.x}px; --y:{m.y}px; --r:{m.r}deg; --d:{m.d}ms; --retard:{m.retard}ms; background:{m.c}"></span>
    {/each}
  </div>
{/if}

<style>
  .pluie { position: fixed; left: 50%; top: calc(110px + var(--haut)); width: 0; height: 0; z-index: 30; pointer-events: none; }
  span { position: absolute; width: 8px; height: 12px; border-radius: 2px; opacity: 0; animation: tombe var(--d) cubic-bezier(.15, .6, .35, 1) var(--retard) forwards; }
  .rond { width: 9px; height: 9px; border-radius: 50%; }
  @keyframes tombe {
    0% { opacity: 1; transform: translate(0, 0) rotate(0) scale(.6); }
    20% { opacity: 1; transform: translate(calc(var(--x) * .6), calc(var(--y) * -.25)) rotate(calc(var(--r) * .3)) scale(1); }
    100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(1); }
  }
</style>
