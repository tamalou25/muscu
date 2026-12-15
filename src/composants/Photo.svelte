<script>
  import Icone from './Icone.svelte';
  import { urlImage } from '../lib/format.js';
  /** Photo d'un exercice (free-exercise-db) ; pictogramme si absente ou hors ligne. */
  let { image, n = 0, taille = 56, alt = '' } = $props();
  let rate = $state(false);
  const src = $derived(urlImage(image, n));
</script>

<div class="photo" style="--t:{typeof taille === 'number' ? taille + 'px' : taille}">
  {#if src && !rate}
    <img {src} {alt} loading="lazy" decoding="async" onerror={() => (rate = true)} />
  {:else}
    <Icone nom="haltere" taille={24} />
  {/if}
</div>

<style>
  .photo { width: var(--t); aspect-ratio: 1; flex: none; border-radius: 14px; background: #ECECE7; color: var(--pale); overflow: hidden; display: flex; align-items: center; justify-content: center; }
  img { width: 100%; height: 100%; object-fit: cover; }
</style>
