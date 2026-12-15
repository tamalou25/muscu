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
  // Relief : chaque muscle reçoit le même dégradé (lumière en haut à gauche, ombre au bord), calé sur sa propre forme
  const id = `relief-${Math.random().toString(36).slice(2, 7)}`;
  const sol = (vue) => { const [x, y, w, h] = vue.split(' ').map(Number); return { cx: x + w / 2, cy: y + h - 16 }; };
</script>

<div class="corps" role={lien ? undefined : 'img'} aria-label={lien ? undefined : label} aria-hidden={lien ? 'true' : undefined}>
  {#each [['avant', 'Avant'], ['dos', 'Dos']] as [cote, titre]}
    {@const c = CORPS[cote]}
    <figure>
      <svg viewBox={c.vue} aria-hidden="true">
        <defs>
          <radialGradient id="{id}-{cote}" cx=".36" cy=".28" r=".85">
            <stop offset="0" class="lumiere" />
            <stop offset=".48" class="milieu" />
            <stop offset="1" class="ombre" />
          </radialGradient>
          <radialGradient id="{id}-sol-{cote}">
            <stop offset="0" class="sol-centre" />
            <stop offset="1" class="sol-bord" />
          </radialGradient>
        </defs>
        <ellipse {...sol(c.vue)} rx="170" ry="22" fill="url(#{id}-sol-{cote})" />
        <path d={c.contour} class="contour" />
        <path d={c.contour} class="relief" fill="url(#{id}-{cote})" />
        {#each ordre(c.parties) as [m, ...traces]}
          {#if lien && m && m !== 'cheveux'}
            <a href="#/exercices/{m}" tabindex="-1" class="zone" data-muscle={m}>
              {#each traces as d}<path {d} fill={fond(m)} class:choisi={m === selection} /><path {d} class="relief" fill="url(#{id}-{cote})" />{/each}
            </a>
          {:else}
            {#each traces as d}<path {d} fill={fond(m)} class:choisi={m && m === selection} class:peau={!m || m === 'cheveux'} /><path {d} class="relief" fill="url(#{id}-{cote})" />{/each}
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
  .relief { stroke: none; pointer-events: none; transition: none; }
  .lumiere { stop-color: #FFFFFF; stop-opacity: var(--relief-lumiere); }
  .milieu { stop-color: #FFFFFF; stop-opacity: 0; }
  .ombre { stop-color: #000000; stop-opacity: var(--relief-ombre); }
  .sol-centre { stop-color: #000000; stop-opacity: var(--relief-sol); }
  .sol-bord { stop-color: #000000; stop-opacity: 0; }
  .zone { cursor: pointer; }
  .zone:hover path, .zone:active path { opacity: .78; }
</style>
