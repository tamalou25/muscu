<script>
  /** variante : principal | sombre | secondaire | fantome | danger */
  let { variante = 'secondaire', large = false, petit = false, disabled = false, type = 'button', label = undefined, onclick, children } = $props();
</script>

<button {type} class="btn {variante}" class:large class:petit {disabled} aria-label={label} {onclick}>
  {@render children?.()}
</button>

<style>
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    min-height: 52px; padding: 0 20px; border-radius: 16px; border: 0;
    font-weight: 700; font-size: 16px; letter-spacing: -.01em;
    transition: transform .12s ease, background-color .15s ease, opacity .15s ease;
  }
  .btn:active:not(:disabled) { transform: scale(.97); }
  .btn:disabled { opacity: .4; cursor: not-allowed; }
  .large { width: 100%; }
  .petit { min-height: 44px; padding: 0 14px; font-size: 14px; border-radius: 12px; }
  .principal { background: var(--accent); color: #fff; }
  .sombre { background: var(--encre); color: #fff; }
  .secondaire { background: var(--carte); color: var(--encre); border: 1.5px solid var(--bord); }
  .fantome { background: transparent; color: var(--accent); }
  .danger { background: transparent; color: var(--danger); border: 1.5px solid #F1C7C3; }
</style>
