<script>
  /** Courbe d'évolution (points : [{date, valeur}]). */
  let { points, unite = 'kg' } = $props();
  const L = 320, H = 150, PAD = { g: 8, d: 8, h: 18, b: 22 };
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
</script>

<svg class="courbe" viewBox="0 0 {L} {H}" role="img" aria-label="Évolution : de {fmt(points[0].valeur)} à {fmt(points.at(-1).valeur)} {unite}">
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--accent)" stop-opacity=".26" />
      <stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
    </linearGradient>
  </defs>
  {#each [0.33, 0.66] as f}
    <line x1={PAD.g} x2={L - PAD.d} y1={PAD.h + f * (H - PAD.h - PAD.b)} y2={PAD.h + f * (H - PAD.h - PAD.b)} class="grille" />
  {/each}
  <line x1={PAD.g} x2={L - PAD.d} y1={H - PAD.b} y2={H - PAD.b} class="base" />
  <path d={aire} fill="url(#{id})" class="aire" />
  <path d={ligne} pathLength="1" class="ligne" />
  {#each points as p, i}
    {#if i === points.length - 1}
      <circle cx={x(i)} cy={y(p.valeur)} r="9" class="halo" />
      <circle cx={x(i)} cy={y(p.valeur)} r="5" class="dernier" />
    {:else}
      <circle cx={x(i)} cy={y(p.valeur)} r="3" class="point" />
    {/if}
  {/each}
  <text x={x(points.length - 1)} y={y(points.at(-1).valeur) - 14} text-anchor={points.length > 1 ? 'end' : 'middle'} class="val">{fmt(points.at(-1).valeur)} {unite}</text>
  <text x={PAD.g} y={H - 6} class="axe">{jour(points[0].date)}</text>
  {#if points.length > 1}<text x={L - PAD.d} y={H - 6} text-anchor="end" class="axe">{jour(points.at(-1).date)}</text>{/if}
</svg>

<style>
  svg { width: 100%; height: auto; display: block; overflow: visible; }
  .grille { stroke: var(--bord-doux); stroke-dasharray: 3 5; }
  .base { stroke: var(--bord); }
  .ligne { fill: none; stroke: var(--accent); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round;
    stroke-dasharray: 1; stroke-dashoffset: 0; animation: trace var(--d-lent) var(--courbe-sortie) both; animation-duration: 900ms; }
  .aire { animation: apparait 900ms ease both; }
  .point { fill: var(--carte); stroke: var(--accent); stroke-width: 2; }
  .dernier { fill: var(--accent); stroke: var(--carte); stroke-width: 2.5; }
  .halo { fill: var(--accent); opacity: .16; }
  .val { font-size: 12.5px; font-weight: 800; fill: var(--accent); font-variant-numeric: tabular-nums; }
  .axe { font-size: 10.5px; font-weight: 600; fill: var(--pale); }
  @keyframes trace { from { stroke-dashoffset: 1; } }
  @keyframes apparait { from { opacity: 0; } }
</style>
