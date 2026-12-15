<script>
  import { registerSW } from 'virtual:pwa-register';
  import { fly } from 'svelte/transition';

  let dispo = $state(false);
  let maj = null;
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    maj = registerSW({ onNeedRefresh: () => { dispo = true; } });
  }
</script>

{#if dispo}
  <div class="maj" role="status" transition:fly={{ y: -20, duration: 200 }}>
    <span>Nouvelle version disponible</span>
    <button onclick={() => maj?.(true)}>Recharger</button>
  </div>
{/if}

<style>
  .maj { position: fixed; top: calc(12px + var(--haut)); left: 16px; right: 16px; max-width: 528px; margin: 0 auto; z-index: 80; display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--encre); color: #fff; padding: 10px 10px 10px 16px; border-radius: 16px; font-weight: 700; font-size: 15px; box-shadow: 0 8px 24px rgba(0,0,0,.2); }
  button { min-height: 40px; padding: 0 14px; border-radius: 10px; border: 0; background: #fff; color: var(--encre); font-weight: 800; }
</style>
