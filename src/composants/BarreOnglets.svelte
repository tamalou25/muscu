<script>
  import Icone from './Icone.svelte';
  let { actif } = $props();
  const ONGLETS = [
    { cle: 'accueil', href: '#/', label: 'Accueil', icone: 'accueil' },
    { cle: 'exercices', href: '#/exercices', label: 'Exercices', icone: 'haltere' },
    { cle: 'progres', href: '#/progres', label: 'Progrès', icone: 'courbe' },
    { cle: 'reglages', href: '#/reglages', label: 'Réglages', icone: 'reglages' },
  ];
</script>

<nav aria-label="Navigation principale">
  {#each ONGLETS as o}
    <a href={o.href} class:actif={actif === o.cle} aria-current={actif === o.cle ? 'page' : undefined}>
      <Icone nom={o.icone} taille={22} />
      <span>{o.label}</span>
    </a>
  {/each}
</nav>

<style>
  nav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; display: grid; grid-template-columns: repeat(4, 1fr); background: rgba(255,255,255,.92); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-top: 1px solid var(--bord); padding-bottom: var(--bas); }
  a { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 10px 0 8px; min-height: 56px; color: var(--pale); text-decoration: none; font-size: 11.5px; font-weight: 700; }
  a.actif { color: var(--accent); }
</style>
