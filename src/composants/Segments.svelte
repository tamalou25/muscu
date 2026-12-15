<script>
  /** Barre de progression en segments. etats : 'fait' | 'actif' | 'a-faire' */
  let { etats, label = 'Progression' } = $props();
</script>

<div class="segments" role="img" aria-label={label}>
  {#each etats as e}
    <div class="seg {e}"></div>
  {/each}
</div>

<style>
  .segments { display: flex; gap: 6px; }
  .seg { flex: 1; height: 6px; border-radius: 3px; background: var(--creux); position: relative; overflow: hidden; transition: background-color var(--d-lent) var(--courbe-sortie); }
  .fait { background: var(--accent); }
  .actif { background: var(--accent-clair); }
</style>
