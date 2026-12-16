<script>
  import { onDestroy } from 'svelte';
  import { numeroJour } from '../lib/poids.js';
  /**
   * Courbe du poids de corps (points : [{date, kg, moyenne}]) : pesées en points, moyenne sur 7 jours en ligne,
   * cible en pointillés. Abscisse au fil des jours. Glisser le doigt (ou les flèches au clavier) lit chaque pesée.
   */
  let { points, cible = null } = $props();
  const L = 320, H = 150, PAD = { g: 8, d: 8, h: 22, b: 22 };
  const jours = $derived(points.map((p) => numeroJour(p.date)));
  const vals = $derived(points.flatMap((p) => [p.kg, p.moyenne]));
  const bas = $derived(Math.min(...vals));
  const haut = $derived(Math.max(...vals));
  // Cible tracée seulement si elle est proche des pesées (sinon la courbe serait écrasée)
  const marge = $derived(Math.max(2, haut - bas));
  const avecCible = $derived(cible !== null && cible >= bas - marge && cible <= haut + marge);
  const min = $derived(Math.min(bas, avecCible ? cible : bas));
  const max = $derived(Math.max(haut, avecCible ? cible : haut));
  // Au moins 2 kg d'amplitude : quelques centaines de grammes ne doivent pas ressembler à une montagne
  const ecart = $derived(Math.max(max - min, 2));
  const milieu = $derived((min + max) / 2);
  const x = (i) => {
    const t0 = jours[0], t1 = jours.at(-1);
    return PAD.g + (t1 === t0 ? (L - PAD.g - PAD.d) / 2 : ((jours[i] - t0) * (L - PAD.g - PAD.d)) / (t1 - t0));
  };
  const y = (v) => PAD.h + (0.5 - (v - milieu) / (ecart * 1.2)) * (H - PAD.h - PAD.b);
  const ligne = $derived(points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.moyenne).toFixed(1)}`).join(' '));
  const aire = $derived(`${ligne} L${x(points.length - 1).toFixed(1)},${H - PAD.b} L${x(0).toFixed(1)},${H - PAD.b} Z`);
  const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const jour = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const id = `p${Math.random().toString(36).slice(2, 7)}`;
  const dernier = $derived(points.at(-1));

  // Lecture d'une pesée : curseur vertical + bulle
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
<div class="zone" role="group" tabindex="0" onkeydown={clavier} onblur={() => (vise = null)}
  aria-label="Moyenne sur 7 jours de {fmt(points[0].moyenne)} à {fmt(dernier.moyenne)} kg{avecCible ? `, cible ${fmt(cible)} kg` : ''}, flèches gauche et droite pour lire chaque pesée">
  <svg bind:this={svg} class="courbe-poids" viewBox="0 0 {L} {H}" aria-hidden="true"
    onpointerdown={viser} onpointermove={viser} onpointerleave={lacher} onpointerup={lacher}>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--accent)" stop-opacity=".12" />
        <stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
      </linearGradient>
    </defs>
    {#each [0.33, 0.66] as f}
      <line x1={PAD.g} x2={L - PAD.d} y1={PAD.h + f * (H - PAD.h - PAD.b)} y2={PAD.h + f * (H - PAD.h - PAD.b)} class="grille" />
    {/each}
    <line x1={PAD.g} x2={L - PAD.d} y1={H - PAD.b} y2={H - PAD.b} class="base" />
    {#if avecCible}
      <line x1={PAD.g} x2={L - PAD.d} y1={y(cible)} y2={y(cible)} class="cible" data-ligne-cible />
      <text x={PAD.g} y={y(cible) + (cible >= dernier.moyenne ? -6 : 14)} class="cible-txt">cible {fmt(cible)} kg</text>
    {/if}
    <path d={aire} fill="url(#{id})" class="aire" />
    {#each points as pt, i}
      <circle cx={x(i)} cy={y(pt.kg)} r={i === vise ? 4.5 : 2.6} class="pesee" class:visee={i === vise} />
    {/each}
    <path d={ligne} pathLength="1" class="ligne" />
    {#if p}
      <line x1={x(vise)} x2={x(vise)} y1={PAD.h - 6} y2={H - PAD.b} class="curseur" />
      <circle cx={x(vise)} cy={y(p.moyenne)} r="4.5" class="point" />
    {/if}
    <circle cx={x(points.length - 1)} cy={y(dernier.moyenne)} r="10" class="halo" />
    <circle cx={x(points.length - 1)} cy={y(dernier.moyenne)} r="5" class="dernier" />
    {#if !p}
      <text x={x(points.length - 1)} y={y(dernier.moyenne) - 15} text-anchor="end" class="val">{fmt(dernier.moyenne)} kg</text>
    {/if}
    <text x={PAD.g} y={H - 6} class="axe">{jour(points[0].date)}</text>
    <text x={L - PAD.d} y={H - 6} text-anchor="end" class="axe">{jour(dernier.date)}</text>
  </svg>
  {#if p}
    <div class="bulle" style="left: clamp(56px, {(x(vise) / L) * 100}%, calc(100% - 56px))" aria-live="polite">
      <strong>{fmt(p.kg)} kg</strong><span>moy. {fmt(p.moyenne)} · {jour(p.date)}</span>
    </div>
  {/if}
  <table class="sr">
    <caption>Pesées et moyenne sur 7 jours</caption>
    <thead><tr><th scope="col">Date</th><th scope="col">Pesée</th><th scope="col">Moyenne 7 jours</th></tr></thead>
    <tbody>{#each points as pt}<tr><th scope="row">{jour(pt.date)}</th><td>{fmt(pt.kg)} kg</td><td>{fmt(pt.moyenne)} kg</td></tr>{/each}</tbody>
  </table>
</div>

<style>
  .zone { position: relative; border-radius: var(--r-champ); }
  svg { width: 100%; height: auto; display: block; overflow: visible; touch-action: pan-y; cursor: crosshair; -webkit-tap-highlight-color: transparent; }
  .grille { stroke: var(--bord-doux); stroke-width: 1; }
  .base { stroke: var(--bord); stroke-width: 1; }
  .cible { stroke: var(--ok); stroke-width: 1.5; stroke-dasharray: 5 4; }
  .cible-txt { font-size: 10.5px; font-weight: 800; fill: var(--ok); }
  .pesee { fill: var(--accent-clair); opacity: .75; transition: r var(--d-rapide) ease; }
  .pesee.visee { opacity: 1; fill: var(--accent); stroke: var(--carte); stroke-width: 2; }
  .ligne { fill: none; stroke: var(--accent); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round;
    stroke-dasharray: 1; stroke-dashoffset: 0; animation: trace 900ms var(--courbe-sortie) both; }
  .aire { animation: apparait 900ms ease both; }
  .point { fill: var(--carte); stroke: var(--accent); stroke-width: 2.5; }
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
