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
  header { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
  div { flex: 1; min-width: 0; }
  p { margin: 0; font-size: 13px; font-weight: 700; color: var(--doux); }
  h1 { font-size: 24px; font-weight: 800; line-height: 1.2; }
  .rond { width: 44px; height: 44px; flex: none; border-radius: 50%; background: var(--carte); box-shadow: var(--ombre); color: var(--encre); display: flex; align-items: center; justify-content: center; }
</style>
