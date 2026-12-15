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
  .aide { margin: -8px 0 16px; color: var(--doux); font-size: 14px; }
  .choix { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  button { min-height: 84px; border-radius: 18px; border: 1.5px solid var(--bord); background: var(--fond); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; }
  button:active { background: var(--accent-doux); border-color: var(--accent); }
  strong { font-size: 20px; font-weight: 800; }
  span { font-size: 12px; color: var(--doux); font-weight: 600; }
</style>
