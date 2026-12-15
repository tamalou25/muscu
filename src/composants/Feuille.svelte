<script>
  import { fly, fade } from 'svelte/transition';
  /** Feuille qui glisse du bas. */
  let { ouverte = false, titre, onfermer = null, children } = $props();
</script>

{#if ouverte}
  <div class="fond" transition:fade={{ duration: 150 }} onclick={() => onfermer?.()} aria-hidden="true"></div>
  <div class="feuille" role="dialog" aria-modal="true" aria-label={titre} transition:fly={{ y: 400, duration: 260 }}>
    <div class="poignee" aria-hidden="true"></div>
    <h2>{titre}</h2>
    {@render children?.()}
  </div>
{/if}

<style>
  .fond { position: fixed; inset: 0; background: rgba(21, 23, 28, .35); z-index: 70; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; z-index: 71; background: var(--carte); border-radius: 28px 28px 0 0; padding: 12px 20px calc(24px + var(--bas)); max-width: 560px; margin: 0 auto; box-shadow: 0 -8px 32px rgba(0,0,0,.12); }
  .poignee { width: 40px; height: 5px; border-radius: 3px; background: var(--bord); margin: 0 auto 16px; }
  h2 { font-size: 20px; font-weight: 800; margin-bottom: 16px; }
</style>
