<script>
  /** Histogramme du volume par semaine : la semaine en cours en accent. */
  let { semaines } = $props();
  const H = 110, L = 320;
  const vmax = $derived(Math.max(1, ...semaines.map((s) => s.volume)));
  const pas = $derived(L / semaines.length);
  const lib = (s) => `${s.debut.getDate()}/${s.debut.getMonth() + 1}`;
</script>

<svg class="barres" viewBox="0 0 {L} {H + 22}" role="img" aria-label="Volume soulevé sur {semaines.length} semaines">
  <line x1="0" x2={L} y1={H} y2={H} class="base" />
  {#each semaines as s, i}
    {@const h = s.volume ? Math.max(6, (s.volume / vmax) * (H - 8)) : 3}
    {@const der = i === semaines.length - 1}
    <rect x={i * pas + pas * 0.2} y={H - h} width={pas * 0.6} height={h} rx="7"
      class:der class:vide={!s.volume} style="animation-delay: {i * 45}ms" />
    <text x={i * pas + pas / 2} y={H + 17} text-anchor="middle" class:der>{lib(s)}</text>
  {/each}
</svg>

<style>
  svg { width: 100%; height: auto; display: block; overflow: visible; }
  .base { stroke: var(--bord-doux); }
  rect { fill: var(--accent-clair); transform-box: fill-box; transform-origin: bottom; animation: monte var(--d-lent) var(--courbe-sortie) both; animation-duration: 650ms; }
  rect.der { fill: var(--accent); opacity: 1; }
  rect.vide { fill: var(--bord); opacity: 1; }
  text { font-size: 10px; font-weight: 600; fill: var(--pale); font-variant-numeric: tabular-nums; }
  text.der { fill: var(--accent); font-weight: 800; }
  @keyframes monte { from { transform: scaleY(0); } }
</style>
