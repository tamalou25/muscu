<script>
  import { CORPS } from '../data/corps.js';
  /**
   * Silhouette anatomique avant + dos.
   * couleurs : { muscle: couleur CSS } ; selection : muscle entouré ;
   * lien : chaque muscle mène à sa liste d'exercices (raccourci visuel, la liste reste l'accès principal).
   */
  let { couleurs = {}, selection = null, lien = false, label = 'Silhouette musculaire' } = $props();
  const fond = (m) => (m === '' ? 'var(--corps-peau)' : m === 'cheveux' ? 'var(--corps-trait)' : couleurs[m] ?? 'var(--corps-muscle)');
  const ordre = (parties) => [...parties].sort((a, b) => (a[0] === selection) - (b[0] === selection));
</script>

<div class="corps" role={lien ? undefined : 'img'} aria-label={lien ? undefined : label} aria-hidden={lien ? 'true' : undefined}>
  {#each [['avant', 'Avant'], ['dos', 'Dos']] as [cote, titre]}
    {@const c = CORPS[cote]}
    <figure>
      <svg viewBox={c.vue} aria-hidden="true">
        <path d={c.contour} class="contour" />
        {#each ordre(c.parties) as [m, ...traces]}
          {#if lien && m && m !== 'cheveux'}
            <a href="#/exercices/{m}" tabindex="-1" class="zone" data-muscle={m}>
              {#each traces as d}<path {d} fill={fond(m)} class:choisi={m === selection} />{/each}
            </a>
          {:else}
            {#each traces as d}<path {d} fill={fond(m)} class:choisi={m && m === selection} class:peau={!m || m === 'cheveux'} />{/each}
          {/if}
        {/each}
      </svg>
      <figcaption>{titre}</figcaption>
    </figure>
  {/each}
</div>

<style>
  .corps { display: grid; grid-template-columns: 1fr 1fr; gap: var(--e-3); }
  figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: var(--e-1); }
  svg { width: 100%; max-width: 170px; aspect-ratio: 640 / 1266; display: block; overflow: visible; }
  figcaption { font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--pale); }
  path { stroke: var(--carte); stroke-width: 1; vector-effect: non-scaling-stroke; stroke-linejoin: round; transition: fill var(--d-lent) var(--courbe-sortie), opacity var(--d-rapide) ease; }
  .contour { fill: var(--corps-peau); stroke: var(--corps-trait); stroke-width: 1.2; }
  .peau { stroke: var(--carte); }
  .choisi { stroke: var(--encre); stroke-width: 1.8; }
  .zone { cursor: pointer; }
  .zone:hover path, .zone:active path { opacity: .78; }
</style>
