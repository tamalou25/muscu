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
  .seg { flex: 1; height: 5px; border-radius: 3px; background: var(--bord); transition: background-color .3s; }
  .fait { background: var(--accent); }
  .actif { background: var(--accent-clair); }
</style>
