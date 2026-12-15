<script>
  import { fly, fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { duree } from '../lib/mouvement.js';
  /** Feuille qui glisse du bas. */
  let { ouverte = false, titre, onfermer = null, children } = $props();
</script>

{#if ouverte}
  <div class="fond" transition:fade={{ duration: duree(180) }} onclick={() => onfermer?.()} aria-hidden="true"></div>
  <div class="feuille" role="dialog" aria-modal="true" aria-label={titre} transition:fly={{ y: 420, duration: duree(320), easing: cubicOut }}>
    <div class="poignee" aria-hidden="true"></div>
    <h2>{titre}</h2>
    {@render children?.()}
  </div>
{/if}

<style>
  .fond { position: fixed; inset: 0; background: var(--voile); z-index: 70; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; z-index: 71; background: var(--carte); border-radius: 30px 30px 0 0; padding: var(--e-3) var(--e-5) calc(var(--e-6) + var(--bas)); max-width: 560px; margin: 0 auto; box-shadow: var(--ombre-haute); }
  .poignee { width: 40px; height: 5px; border-radius: 3px; background: var(--bord); margin: 0 auto var(--e-4); }
  h2 { font-size: var(--t-titre-3); font-weight: var(--g-noir); margin-bottom: var(--e-4); }
</style>
