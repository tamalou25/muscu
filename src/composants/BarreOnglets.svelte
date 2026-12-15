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
      <span class="pastille"><Icone nom={o.icone} taille={22} epaisseur={actif === o.cle ? 2.4 : 2} /></span>
      <span>{o.label}</span>
    </a>
  {/each}
</nav>

<style>
  nav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40; display: grid; grid-template-columns: repeat(4, 1fr); background: var(--barre); backdrop-filter: blur(16px) saturate(1.4); -webkit-backdrop-filter: blur(16px) saturate(1.4); border-top: 1px solid var(--bord-doux); padding: 0 var(--e-2) var(--bas); }
  a { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 0 8px; min-height: 60px; color: var(--pale); text-decoration: none; font-size: 11.5px; font-weight: var(--g-fort); transition: color var(--d-rapide) ease; }
  .pastille { width: 52px; height: 30px; border-radius: var(--r-pilule); display: flex; align-items: center; justify-content: center; transition: background-color var(--d-moyen) var(--courbe-sortie), transform var(--d-rapide) var(--courbe-sortie); }
  a:active .pastille { transform: scale(.9); }
  a.actif { color: var(--accent); font-weight: var(--g-noir); }
  a.actif .pastille { background: var(--accent-doux); }
</style>
