<script>
  import Icone from './Icone.svelte';
  /** En-tête d'un sous-écran : bouton retour + titre. */
  let { titre, retour, sur = null, children } = $props();
</script>

<header>
  <a class="rond" href={retour} aria-label="Retour"><Icone nom="retour" /></a>
  <div>
    {#if sur}<p>{sur}</p>{/if}
    <h1>{titre}</h1>
  </div>
  {@render children?.()}
</header>

<style>
  header { display: flex; align-items: center; gap: var(--e-3); margin-bottom: var(--e-5); }
  div { flex: 1; min-width: 0; }
  p { margin: 0; font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); }
  h1 { font-size: var(--t-titre-2); font-weight: var(--g-noir); line-height: 1.15; }
  .rond { width: 44px; height: 44px; flex: none; border-radius: 50%; background: var(--carte); box-shadow: var(--ombre); color: var(--encre); display: flex; align-items: center; justify-content: center; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rond:active { transform: scale(.92); }
</style>
