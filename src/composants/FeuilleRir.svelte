<script>
  import Feuille from './Feuille.svelte';
  /** « Il te restait combien de reps ? » après la dernière série d'un exercice. */
  let { ouverte, onchoix } = $props();
  const CHOIX = [
    [0, '0', 'à la limite'],
    [1, '1 – 2', 'un peu de marge'],
    [3, '3 ou plus', 'trop facile'],
  ];
</script>

<Feuille {ouverte} titre="Il te restait combien de reps ?" onfermer={() => onchoix(null)}>
  <p class="aide">Sur la dernière série. Ça règle la charge de la prochaine fois.</p>
  <div class="choix">
    {#each CHOIX as [v, t, s]}
      <button onclick={() => onchoix(v)}><strong>{t}</strong><span>{s}</span></button>
    {/each}
  </div>
</Feuille>

<style>
  .aide { margin: calc(-1 * var(--e-2)) 0 var(--e-4); color: var(--doux); font-size: 14px; }
  .choix { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--e-2); }
  button { min-height: 88px; border-radius: var(--r-tuile); border: 1.5px solid var(--bord); background: var(--creux); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--e-1); transition: transform var(--d-rapide) var(--courbe-sortie), background-color var(--d-rapide) ease, border-color var(--d-rapide) ease; }
  button:active { transform: var(--appui); background: var(--accent-doux); border-color: var(--accent); }
  strong { font-size: var(--t-titre-3); font-weight: var(--g-noir); font-variant-numeric: tabular-nums; }
  span { font-size: var(--t-legende); color: var(--doux); font-weight: var(--g-normal); }
</style>
