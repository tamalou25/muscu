<script module>
  /** File de messages courts, avec action facultative (« Annuler »). */
  export const toasts = $state({ liste: [] });
  let n = 0;
  export function toast(texte, action = null, duree = 3500) {
    const id = ++n;
    toasts.liste.push({ id, texte, action });
    setTimeout(() => { toasts.liste = toasts.liste.filter((t) => t.id !== id); }, duree);
  }
</script>

<script>
  import { fly } from 'svelte/transition';
  const fermer = (id) => { toasts.liste = toasts.liste.filter((t) => t.id !== id); };
</script>

<div class="zone" aria-live="polite">
  {#each toasts.liste as t (t.id)}
    <div class="toast" transition:fly={{ y: 20, duration: 200 }}>
      <span>{t.texte}</span>
      {#if t.action}
        <button onclick={() => { t.action.fn(); fermer(t.id); }}>{t.action.label}</button>
      {/if}
    </div>
  {/each}
</div>

<style>
  .zone { position: fixed; left: 16px; right: 16px; bottom: calc(96px + var(--bas)); display: flex; flex-direction: column; align-items: center; gap: 8px; z-index: 60; pointer-events: none; }
  .toast { pointer-events: auto; display: flex; align-items: center; gap: 16px; background: var(--encre); color: #fff; padding: 12px 16px; border-radius: 14px; font-size: 15px; font-weight: 600; box-shadow: 0 8px 24px rgba(0,0,0,.18); max-width: 480px; }
  button { background: none; border: 0; color: #9DB4FF; font-weight: 800; min-height: 32px; padding: 0 4px; }
</style>
