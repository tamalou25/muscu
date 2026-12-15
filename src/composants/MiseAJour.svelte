<script>
  import { registerSW } from 'virtual:pwa-register';
  import { fly } from 'svelte/transition';
  import { duree } from '../lib/mouvement.js';

  let dispo = $state(false);
  let maj = null;
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    maj = registerSW({ onNeedRefresh: () => { dispo = true; } });
  }
</script>

{#if dispo}
  <div class="maj" role="status" transition:fly={{ y: -20, duration: duree(220) }}>
    <span>Nouvelle version disponible</span>
    <button onclick={() => maj?.(true)}>Recharger</button>
  </div>
{/if}

<style>
  .maj { position: fixed; top: calc(var(--e-3) + var(--haut)); left: var(--e-4); right: var(--e-4); max-width: 528px; margin: 0 auto; z-index: 80; display: flex; align-items: center; justify-content: space-between; gap: var(--e-3); background: var(--inverse); color: var(--sur-inverse); padding: 10px 10px 10px var(--e-4); border-radius: var(--r-bouton); font-weight: var(--g-fort); font-size: var(--t-corps); box-shadow: var(--ombre-haute); }
  button { min-height: 40px; padding: 0 14px; border-radius: var(--r-petit); border: 0; background: var(--accent-inverse); color: var(--inverse); font-weight: var(--g-noir); }
</style>
