<script>
  import { recapCourant } from '../lib/recap.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { nombre } from '../lib/format.js';
  import Bouton from '../composants/Bouton.svelte';
  import Icone from '../composants/Icone.svelte';
  import Nombre from '../composants/Nombre.svelte';
  import Confettis from '../composants/Confettis.svelte';

  const MOTS = ['Bien joué', 'Solide', 'Belle séance', 'Du bon travail'];
  const mot = MOTS[Math.floor(Math.random() * MOTS.length)];

  const r = $derived(recapCourant.recap);
  $effect(() => { if (!r) location.hash = '#/'; });

  function retour() {
    recapCourant.recap = null;
    location.hash = '#/';
  }
</script>

{#if r}
  <Confettis />
  <div class="ecran" data-ecran="recap">
    <div class="haut">
      <div class="medaille">
        <span class="onde" aria-hidden="true"></span>
        <Icone nom="check" taille={38} epaisseur={3} />
      </div>
      <p class="surtitre">Séance enregistrée</p>
      <h1>{mot} !</h1>
      <p class="nom-seance">{r.nom}</p>
    </div>

    <div class="stats">
      <div class="stat" style="animation-delay: 120ms"><span class="val"><Nombre valeur={r.duree} /></span><span class="lib">{r.duree > 1 ? 'minutes' : 'minute'}</span></div>
      <div class="stat" style="animation-delay: 200ms"><span class="val"><Nombre valeur={r.series} /></span><span class="lib">séries</span></div>
      <div class="stat" style="animation-delay: 280ms"><span class="val"><Nombre valeur={r.volume >= 1000 ? r.volume / 1000 : r.volume} format={(n) => (r.volume >= 1000 ? nombre(n) + ' t' : nombre(n === r.volume ? n : Math.round(n)))} /></span><span class="lib">{r.volume >= 1000 ? 'soulevées' : 'kg soulevés'}</span></div>
    </div>

    {#if r.records.length}
      <section class="carte records">
        <h2><Icone nom="trophee" /> {r.records.length > 1 ? `${r.records.length} nouveaux records` : 'Nouveau record'}</h2>
        <ul>
          {#each r.records as id, i}
            <li style="animation-delay: {400 + i * 80}ms">{PAR_ID.get(id)?.nom ?? id}</li>
          {/each}
        </ul>
      </section>
    {/if}
    {#if r.objectifs?.length}
      <section class="carte objectifs" data-recap-objectifs>
        <h2><Icone nom="cible" /> {r.objectifs.length > 1 ? `${r.objectifs.length} objectifs atteints` : 'Objectif atteint'}</h2>
        <ul>
          {#each r.objectifs as o, i}
            <li style="animation-delay: {480 + i * 80}ms">{PAR_ID.get(o.exId)?.nom ?? o.exId} <span>{o.poids ? `${nombre(o.poids)} kg × ${o.reps}` : `${o.reps} reps`}</span></li>
          {/each}
        </ul>
      </section>
    {/if}
    <p class="note">Les charges de la prochaine séance sont déjà calculées à partir de ce que tu viens de faire.</p>

    <div class="bas">
      <Bouton variante="sombre" large onclick={retour}>Retour à l'accueil</Bouton>
    </div>
  </div>
{/if}

<style>
  .haut { text-align: center; padding-top: var(--e-6); }
  .medaille { position: relative; width: 88px; height: 88px; border-radius: 50%; background: var(--ok); color: var(--carte); display: flex; align-items: center; justify-content: center; margin: 0 auto var(--e-5); box-shadow: 0 12px 30px color-mix(in srgb, var(--ok) 35%, transparent); animation: pop 600ms var(--courbe-ressort) both; }
  .onde { position: absolute; inset: 0; border-radius: 50%; border: 3px solid var(--ok); animation: onde 1200ms var(--courbe-sortie) 250ms both; }
  @keyframes pop { from { transform: scale(.3) rotate(-25deg); opacity: 0; } }
  @keyframes onde { from { transform: scale(1); opacity: .7; } to { transform: scale(1.9); opacity: 0; } }
  h1 { font-size: var(--t-titre-1); font-weight: var(--g-noir); letter-spacing: -.03em; margin-top: var(--e-1); animation: monte var(--d-lent) var(--courbe-sortie) 120ms both; }
  .nom-seance { margin: 2px 0 0; color: var(--doux); font-weight: var(--g-fort); font-size: var(--t-corps); }
  @keyframes monte { from { opacity: 0; transform: translateY(10px); } }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--e-2); margin-top: 28px; }
  .stat { background: var(--carte); border-radius: var(--r-tuile); box-shadow: var(--ombre); padding: var(--e-4) var(--e-2); display: flex; flex-direction: column; align-items: center; gap: 2px; animation: monte var(--d-lent) var(--courbe-sortie) both; }
  .val { font-size: 28px; font-weight: var(--g-noir); letter-spacing: -.035em; font-variant-numeric: tabular-nums; }
  .lib { font-size: 12.5px; color: var(--doux); font-weight: var(--g-normal); }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: var(--e-4); }
  .records { background: var(--record-doux); box-shadow: none; animation: monte var(--d-lent) var(--courbe-sortie) 350ms both; }
  .records h2 { font-size: var(--t-sous-titre); font-weight: var(--g-noir); display: flex; gap: var(--e-2); align-items: center; color: var(--record); }
  ul { margin: 10px 0 0; padding: 0; list-style: none; }
  li { padding: 10px 0; border-top: 1px solid color-mix(in srgb, var(--record) 18%, transparent); font-weight: var(--g-fort); animation: monte var(--d-moyen) var(--courbe-sortie) both; }
  .objectifs { background: var(--ok-doux); box-shadow: none; animation: monte var(--d-lent) var(--courbe-sortie) 420ms both; }
  .objectifs h2 { font-size: var(--t-sous-titre); font-weight: var(--g-noir); display: flex; gap: var(--e-2); align-items: center; color: var(--ok); }
  .objectifs li { display: flex; justify-content: space-between; gap: var(--e-3); border-top-color: color-mix(in srgb, var(--ok) 18%, transparent); }
  .objectifs li span { color: var(--ok); font-weight: var(--g-noir); white-space: nowrap; }
  .note { margin: var(--e-5) var(--e-1) 0; color: var(--doux); font-size: 14px; text-align: center; line-height: 1.5; }
  .bas { margin-top: 28px; }
</style>
