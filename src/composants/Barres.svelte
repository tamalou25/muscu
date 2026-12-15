<script>
  import { onDestroy } from 'svelte';
  import { volumeTexte } from '../lib/format.js';
  /** Histogramme du volume par semaine : la semaine en cours en accent ; toucher une barre affiche sa semaine. */
  let { semaines } = $props();
  const H = 110, L = 320, HAUT = 18, LARGEUR = 22, ARRONDI = 4;
  const vmax = $derived(Math.max(1, ...semaines.map((s) => s.volume)));
  const pas = $derived(L / semaines.length);
  const imax = $derived(semaines.reduce((m, s, i) => (s.volume > semaines[m].volume ? i : m), 0));
  const lib = (s) => `${s.debut.getDate()}/${s.debut.getMonth() + 1}`;
  const libLong = (s) => s.debut.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const haut = (s) => (s.volume / vmax) * (H - HAUT - 4);
  // Barre au bout arrondi, carrée sur la ligne de base
  const barre = (i, h) => {
    const g = i * pas + (pas - LARGEUR) / 2, d = g + LARGEUR, t = H - h, r = Math.min(ARRONDI, h, LARGEUR / 2);
    return `M${g},${H} V${t + r} Q${g},${t} ${g + r},${t} H${d - r} Q${d},${t} ${d},${t + r} V${H} Z`;
  };

  let vise = $state(null);
  let svg;
  let minuterie;
  const s = $derived(vise === null ? null : semaines[vise]);
  function viser(e) {
    const r = svg.getBoundingClientRect();
    vise = Math.max(0, Math.min(semaines.length - 1, Math.floor(((e.clientX - r.left) / r.width) * semaines.length)));
    clearTimeout(minuterie);
  }
  function lacher(e) {
    clearTimeout(minuterie);
    if (e.pointerType === 'mouse') vise = null;
    else minuterie = setTimeout(() => (vise = null), 2500);
  }
  function clavier(e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const n = semaines.length - 1;
      vise = vise === null ? n : Math.max(0, Math.min(n, vise + (e.key === 'ArrowRight' ? 1 : -1)));
    } else if (e.key === 'Escape') vise = null;
  }
  onDestroy(() => clearTimeout(minuterie));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div class="zone" role="group" tabindex="0" aria-label="Volume soulevé sur {semaines.length} semaines, flèches gauche et droite pour lire chaque semaine"
  onkeydown={clavier} onblur={() => (vise = null)}>
  <svg bind:this={svg} class="barres" viewBox="0 0 {L} {H + 22}" aria-hidden="true"
    onpointerdown={viser} onpointermove={viser} onpointerleave={lacher} onpointerup={lacher}>
    <line x1="0" x2={L} y1={H} y2={H} class="base" />
    {#each semaines as sem, i}
      {@const der = i === semaines.length - 1}
      {#if sem.volume}
        <path d={barre(i, Math.max(ARRONDI, haut(sem)))} class:der class:eteinte={vise !== null && vise !== i} style="animation-delay: {i * 45}ms" />
        {#if vise === null && (der || i === imax)}
          <text x={i * pas + pas / 2} y={H - Math.max(ARRONDI, haut(sem)) - 6} text-anchor="middle" class="val">{volumeTexte(sem.volume)}</text>
        {/if}
      {/if}
      <text x={i * pas + pas / 2} y={H + 17} text-anchor="middle" class="axe" class:der>{lib(sem)}</text>
    {/each}
  </svg>
  {#if s}
    <div class="bulle" style="left: clamp(56px, {((vise + 0.5) / semaines.length) * 100}%, calc(100% - 56px))" aria-live="polite">
      <strong>{volumeTexte(s.volume)}</strong>
      <span>semaine du {libLong(s)}, {s.seances} séance{s.seances > 1 ? 's' : ''}</span>
    </div>
  {/if}
  <table class="sr">
    <caption>Volume par semaine</caption>
    <tbody>{#each semaines as sem}<tr><th scope="row">Semaine du {libLong(sem)}</th><td>{volumeTexte(sem.volume)}, {sem.seances} séances</td></tr>{/each}</tbody>
  </table>
</div>

<style>
  .zone { position: relative; border-radius: var(--r-champ); }
  svg { width: 100%; height: auto; display: block; overflow: visible; touch-action: pan-y; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .base { stroke: var(--bord); stroke-width: 1; }
  path { fill: var(--accent-clair); transform-box: fill-box; transform-origin: bottom; animation: monte 650ms var(--courbe-sortie) both; transition: opacity var(--d-rapide) ease; }
  path.der { fill: var(--accent); }
  path.eteinte { opacity: .35; }
  .val { font-size: 10.5px; font-weight: 800; fill: var(--encre); }
  .axe { font-size: 10px; font-weight: 600; fill: var(--pale); font-variant-numeric: tabular-nums; }
  .axe.der { fill: var(--encre); font-weight: 800; }
  .bulle { position: absolute; top: -10px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; padding: 5px 10px; border-radius: 10px; background: var(--inverse); color: var(--sur-inverse); box-shadow: var(--ombre-haute); pointer-events: none; white-space: nowrap; line-height: 1.2; }
  .bulle strong { font-size: var(--t-petit); font-weight: var(--g-noir); }
  .bulle span { font-size: var(--t-legende); opacity: .8; }
  @keyframes monte { from { transform: scaleY(0); } }
</style>
