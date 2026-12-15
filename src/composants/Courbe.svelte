<script>
  import { onDestroy } from 'svelte';
  /** Courbe d'évolution (points : [{date, valeur}]). Glisser le doigt (ou les flèches au clavier) affiche chaque séance. */
  let { points, unite = 'kg' } = $props();
  const L = 320, H = 150, PAD = { g: 8, d: 8, h: 22, b: 22 };
  const vals = $derived(points.map((p) => p.valeur));
  const min = $derived(Math.min(...vals));
  const max = $derived(Math.max(...vals));
  const ecart = $derived(max - min || Math.max(1, max * 0.1));
  const x = (i) => PAD.g + (points.length === 1 ? (L - PAD.g - PAD.d) / 2 : (i * (L - PAD.g - PAD.d)) / (points.length - 1));
  const y = (v) => PAD.h + (1 - (v - min + ecart * 0.1) / (ecart * 1.2)) * (H - PAD.h - PAD.b);
  const ligne = $derived(points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.valeur).toFixed(1)}`).join(' '));
  const aire = $derived(`${ligne} L${x(points.length - 1).toFixed(1)},${H - PAD.b} L${x(0).toFixed(1)},${H - PAD.b} Z`);
  const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const jour = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const id = `g${Math.random().toString(36).slice(2, 7)}`;
  // Repères marqués seulement s'il y en a peu (sinon la ligne suffit)
  const reperes = $derived(points.length <= 12);

  // Lecture d'un point : curseur vertical + bulle
  let vise = $state(null);
  let svg;
  let minuterie;
  const p = $derived(vise === null ? null : points[vise]);
  function viser(e) {
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * L;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    vise = best;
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
      const n = points.length - 1;
      vise = vise === null ? n : Math.max(0, Math.min(n, vise + (e.key === 'ArrowRight' ? 1 : -1)));
    } else if (e.key === 'Escape') vise = null;
  }
  onDestroy(() => clearTimeout(minuterie));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div class="zone" role="group" tabindex="0" aria-label="Évolution de {fmt(points[0].valeur)} à {fmt(points.at(-1).valeur)} {unite}, flèches gauche et droite pour lire chaque séance"
  onkeydown={clavier} onblur={() => (vise = null)}>
  <svg bind:this={svg} class="courbe" viewBox="0 0 {L} {H}" aria-hidden="true"
    onpointerdown={viser} onpointermove={viser} onpointerleave={lacher} onpointerup={lacher}>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--accent)" stop-opacity=".14" />
        <stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
      </linearGradient>
    </defs>
    {#each [0.33, 0.66] as f}
      <line x1={PAD.g} x2={L - PAD.d} y1={PAD.h + f * (H - PAD.h - PAD.b)} y2={PAD.h + f * (H - PAD.h - PAD.b)} class="grille" />
    {/each}
    <line x1={PAD.g} x2={L - PAD.d} y1={H - PAD.b} y2={H - PAD.b} class="base" />
    <path d={aire} fill="url(#{id})" class="aire" />
    <path d={ligne} pathLength="1" class="ligne" />
    {#if p}
      <line x1={x(vise)} x2={x(vise)} y1={PAD.h - 6} y2={H - PAD.b} class="curseur" />
    {/if}
    {#each points as pt, i}
      {#if i === points.length - 1}
        <circle cx={x(i)} cy={y(pt.valeur)} r="10" class="halo" />
        <circle cx={x(i)} cy={y(pt.valeur)} r="5" class="dernier" />
      {:else if reperes || i === vise}
        <circle cx={x(i)} cy={y(pt.valeur)} r={i === vise ? 5.5 : 4} class="point" />
      {/if}
    {/each}
    {#if !p}
      <text x={x(points.length - 1)} y={y(points.at(-1).valeur) - 15} text-anchor={points.length > 1 ? 'end' : 'middle'} class="val">{fmt(points.at(-1).valeur)} {unite}</text>
    {/if}
    <text x={PAD.g} y={H - 6} class="axe">{jour(points[0].date)}</text>
    {#if points.length > 1}<text x={L - PAD.d} y={H - 6} text-anchor="end" class="axe">{jour(points.at(-1).date)}</text>{/if}
  </svg>
  {#if p}
    <div class="bulle" style="left: clamp(44px, {(x(vise) / L) * 100}%, calc(100% - 44px))" aria-live="polite">
      <strong>{fmt(p.valeur)} {unite}</strong><span>{jour(p.date)}</span>
    </div>
  {/if}
  <table class="sr">
    <caption>Valeurs par séance</caption>
    <tbody>{#each points as pt}<tr><th scope="row">{jour(pt.date)}</th><td>{fmt(pt.valeur)} {unite}</td></tr>{/each}</tbody>
  </table>
</div>

<style>
  .zone { position: relative; border-radius: var(--r-champ); }
  svg { width: 100%; height: auto; display: block; overflow: visible; touch-action: pan-y; cursor: crosshair; -webkit-tap-highlight-color: transparent; }
  .grille { stroke: var(--bord-doux); stroke-width: 1; }
  .base { stroke: var(--bord); stroke-width: 1; }
  .ligne { fill: none; stroke: var(--accent); stroke-width: 2.25; stroke-linejoin: round; stroke-linecap: round;
    stroke-dasharray: 1; stroke-dashoffset: 0; animation: trace var(--d-lent) var(--courbe-sortie) both; animation-duration: 900ms; }
  .aire { animation: apparait 900ms ease both; }
  .point { fill: var(--accent); stroke: var(--carte); stroke-width: 2; }
  .dernier { fill: var(--accent); stroke: var(--carte); stroke-width: 2.5; }
  .halo { fill: var(--accent); opacity: .14; }
  .curseur { stroke: var(--pale); stroke-width: 1; }
  .val { font-size: 12.5px; font-weight: 800; fill: var(--encre); }
  .axe { font-size: 10.5px; font-weight: 600; fill: var(--pale); font-variant-numeric: tabular-nums; }
  .bulle { position: absolute; top: -6px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; padding: 5px 10px; border-radius: 10px; background: var(--inverse); color: var(--sur-inverse); box-shadow: var(--ombre-haute); pointer-events: none; white-space: nowrap; line-height: 1.2; }
  .bulle strong { font-size: var(--t-petit); font-weight: var(--g-noir); }
  .bulle span { font-size: var(--t-legende); opacity: .8; }
  @keyframes trace { from { stroke-dashoffset: 1; } }
  @keyframes apparait { from { opacity: 0; } }
</style>
