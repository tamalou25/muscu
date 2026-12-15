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
  import { backOut } from 'svelte/easing';
  import { duree } from '../lib/mouvement.js';
  const fermer = (id) => { toasts.liste = toasts.liste.filter((t) => t.id !== id); };
</script>

<div class="zone" aria-live="polite">
  {#each toasts.liste as t (t.id)}
    <div class="toast" transition:fly={{ y: 24, duration: duree(260), easing: backOut }}>
      <span>{t.texte}</span>
      {#if t.action}
        <button onclick={() => { t.action.fn(); fermer(t.id); }}>{t.action.label}</button>
      {/if}
    </div>
  {/each}
</div>

<style>
  .zone { position: fixed; left: var(--e-4); right: var(--e-4); bottom: calc(100px + var(--bas)); display: flex; flex-direction: column; align-items: center; gap: var(--e-2); z-index: 60; pointer-events: none; }
  .toast { pointer-events: auto; display: flex; align-items: center; gap: var(--e-4); background: var(--inverse); color: var(--sur-inverse); padding: var(--e-3) var(--e-4); border-radius: var(--r-champ); font-size: var(--t-corps); font-weight: var(--g-fort); box-shadow: var(--ombre-haute); max-width: 480px; }
  button { background: none; border: 0; color: var(--accent-inverse); font-weight: var(--g-noir); min-height: 36px; padding: 0 var(--e-1); }
</style>
