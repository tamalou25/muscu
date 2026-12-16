<script>
  import Icone from './Icone.svelte';
  import { urlImage } from '../lib/format.js';
  import { mouvementReduit } from '../lib/mouvement.js';

  /**
   * Les deux photos d'un exercice (début et fin du mouvement, free-exercise-db) en alternance,
   * comme une petite vidéo. Photo fixe si « réduire les animations » ; pictogramme si absente ou hors ligne.
   */
  let { image, taille = 72, alt = '' } = $props();
  let ratees = $state([false, false]);
  let n = $state(0);

  $effect(() => {
    image; // nouvelle photo : on repart de la première
    ratees = [false, false];
    n = 0;
  });

  $effect(() => {
    if (!image || mouvementReduit()) return;
    const id = setInterval(() => { if (!ratees[1]) n = 1 - n; }, 1100);
    return () => clearInterval(id);
  });
</script>

<div class="photo" style="--t:{taille}px" data-photo-animee>
  {#if image && !ratees[0]}
    {#each [0, 1] as k (k)}
      {#if !ratees[k]}
        <img src={urlImage(image, k)} alt={k === 0 ? alt : ''} class:visible={n === k} decoding="async"
          onerror={() => (ratees[k] = true)} />
      {/if}
    {/each}
  {:else}
    <Icone nom="haltere" taille={26} />
  {/if}
</div>

<style>
  .photo { position: relative; width: var(--t); aspect-ratio: 1; flex: none; border-radius: var(--r-champ); background: #fff; color: #8A8F99; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .35s ease; }
  img.visible { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { img { transition: none; } }
</style>
