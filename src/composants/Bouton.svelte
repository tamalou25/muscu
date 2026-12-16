<script>
  /** variante : principal | sombre | blanc (sur carte héros) | secondaire | fantome | danger */
  let { variante = 'secondaire', large = false, petit = false, disabled = false, type = 'button', label = undefined, onclick, children } = $props();
</script>

<button {type} class="btn {variante}" class:large class:petit {disabled} aria-label={label} {onclick}>
  {@render children?.()}
</button>

<style>
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: var(--e-2);
    min-height: 54px; padding: 0 var(--e-5); border-radius: var(--r-bouton); border: 0;
    font-weight: var(--g-noir); font-size: var(--t-base); letter-spacing: -.01em;
    transition: transform var(--d-rapide) var(--courbe-sortie), background-color var(--d-rapide) ease, box-shadow var(--d-rapide) ease, opacity var(--d-rapide) ease;
  }
  .btn:active:not(:disabled) { transform: var(--appui); }
  .btn:disabled { opacity: .4; cursor: not-allowed; }
  .large { width: 100%; }
  .petit { min-height: 44px; padding: 0 var(--e-4); font-size: var(--t-petit); border-radius: var(--r-champ); }
  .principal { background: var(--accent); color: var(--sur-accent); box-shadow: 0 6px 18px color-mix(in srgb, var(--accent) 28%, transparent); }
  .principal:active:not(:disabled) { background: var(--accent-fort); }
  .sombre { background: var(--inverse); color: var(--sur-inverse); box-shadow: 0 6px 18px rgba(18, 20, 23, .16); }
  .blanc { background: var(--sur-heros); color: var(--heros-2); box-shadow: 0 8px 20px -6px rgba(10, 16, 50, .35); }
  .blanc:active:not(:disabled) { background: var(--sur-heros-doux); }
  .secondaire { background: var(--carte); color: var(--encre); border: 1.5px solid var(--bord); }
  .secondaire:active:not(:disabled) { background: var(--creux); }
  .fantome { background: transparent; color: var(--accent); }
  .fantome:active:not(:disabled) { background: var(--accent-doux); }
  .danger { background: transparent; color: var(--danger); border: 1.5px solid var(--danger-bord); }
  .danger:active:not(:disabled) { background: var(--danger-doux); }
</style>
