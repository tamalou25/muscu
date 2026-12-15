<script module>
  /** Minuteur de repos partagé (survit aux changements d'écran). */
  export const repos = $state({ fin: 0, total: 0, actif: false });
  export function lancerRepos(secondes) {
    repos.total = secondes;
    repos.fin = Date.now() + secondes * 1000;
    repos.actif = true;
  }
</script>

<script>
  import { fly } from 'svelte/transition';
  import { backOut } from 'svelte/easing';
  import { duree } from '../lib/mouvement.js';
  import { bip, vibrer } from '../lib/son.js';

  let maintenant = $state(Date.now());
  $effect(() => {
    const id = setInterval(() => {
      maintenant = Date.now();
      if (repos.actif && maintenant >= repos.fin) {
        repos.actif = false;
        vibrer([300, 120, 300]);
        bip(880, 0.2); setTimeout(() => bip(1175, 0.3), 220);
      }
    }, 250);
    return () => clearInterval(id);
  });

  const reste = $derived(Math.max(0, Math.ceil((repos.fin - maintenant) / 1000)));
  const ratio = $derived(repos.total ? reste / repos.total : 0);
  const C = 2 * Math.PI * 18;
</script>

{#if repos.actif}
  <div class="bandeau" role="timer" aria-label="Repos" transition:fly={{ y: 120, duration: duree(300), easing: backOut }}>
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="none" stroke="var(--sombre-2)" stroke-width="4" />
      <circle cx="22" cy="22" r="18" fill="none" stroke="var(--accent-clair)" stroke-width="4" stroke-linecap="round"
        stroke-dasharray={C} stroke-dashoffset={C * (1 - ratio)} transform="rotate(-90 22 22)" style="transition: stroke-dashoffset .25s linear" />
    </svg>
    <div class="texte">
      <span class="etiquette">Repos</span>
      <span class="temps">{Math.floor(reste / 60)}:{String(reste % 60).padStart(2, '0')}</span>
    </div>
    <button class="plus" onclick={() => { repos.fin += 15000; repos.total += 15; }}>+15 s</button>
    <button class="passer" onclick={() => (repos.actif = false)}>Passer</button>
  </div>
{/if}

<style>
  .bandeau { position: fixed; left: var(--e-4); right: var(--e-4); bottom: calc(var(--e-4) + var(--bas)); max-width: 528px; margin: 0 auto; z-index: 50; background: var(--sombre); color: #fff; border-radius: var(--r-tuile); padding: var(--e-3) var(--e-3) var(--e-3) var(--e-4); display: flex; align-items: center; gap: var(--e-3); box-shadow: var(--ombre-haute); }
  .texte { flex: 1; display: flex; flex-direction: column; }
  .etiquette { font-size: var(--t-legende); color: var(--sur-sombre); font-weight: var(--g-fort); }
  .temps { font-size: 26px; font-weight: var(--g-noir); font-variant-numeric: tabular-nums; letter-spacing: -.02em; line-height: 1.1; }
  button { min-height: 46px; border: 0; border-radius: var(--r-champ); font-weight: var(--g-noir); font-size: var(--t-corps); padding: 0 14px; transition: transform var(--d-rapide) var(--courbe-sortie); }
  button:active { transform: scale(.94); }
  .plus { background: var(--sombre-2); color: #fff; }
  .passer { background: #fff; color: #121417; padding: 0 18px; }
</style>
