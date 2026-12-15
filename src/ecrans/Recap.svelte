<script>
  import { recapCourant } from '../lib/recap.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { nombre } from '../lib/format.js';
  import Bouton from '../composants/Bouton.svelte';
  import Icone from '../composants/Icone.svelte';

  const r = $derived(recapCourant.recap);
  $effect(() => { if (!r) location.hash = '#/'; });

  function retour() {
    recapCourant.recap = null;
    location.hash = '#/';
  }
</script>

{#if r}
  <div class="ecran" data-ecran="recap">
    <div class="haut">
      <div class="medaille"><Icone nom="check" taille={36} epaisseur={3} /></div>
      <p class="sur">Séance enregistrée</p>
      <h1>{r.nom}</h1>
    </div>

    <div class="stats">
      <div class="stat"><span class="val">{r.duree}</span><span class="lib">minutes</span></div>
      <div class="stat"><span class="val">{r.series}</span><span class="lib">séries</span></div>
      <div class="stat"><span class="val">{r.volume >= 1000 ? nombre(r.volume / 1000) + ' t' : nombre(r.volume)}</span><span class="lib">{r.volume >= 1000 ? 'soulevées' : 'kg soulevés'}</span></div>
    </div>

    {#if r.records.length}
      <section class="carte">
        <h2><Icone nom="trophee" /> Nouveaux records</h2>
        <ul>
          {#each r.records as id}
            <li>{PAR_ID.get(id)?.nom ?? id}</li>
          {/each}
        </ul>
      </section>
    {:else}
      <p class="note">Les charges de la prochaine séance sont déjà calculées à partir de ce que tu viens de faire.</p>
    {/if}

    <div class="bas">
      <Bouton variante="sombre" large onclick={retour}>Retour à l'accueil</Bouton>
    </div>
  </div>
{/if}

<style>
  .haut { text-align: center; padding-top: 24px; }
  .medaille { width: 80px; height: 80px; border-radius: 50%; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; margin: 0 auto 18px; box-shadow: 0 10px 30px rgba(29, 78, 216, .3); animation: pop .4s cubic-bezier(.2, 1.4, .4, 1); }
  @keyframes pop { from { transform: scale(.4); opacity: 0; } }
  .sur { margin: 0; font-weight: 700; color: var(--doux); font-size: 14px; }
  h1 { font-size: 30px; font-weight: 800; margin-top: 4px; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 28px; }
  .stat { background: var(--carte); border-radius: 20px; box-shadow: var(--ombre); padding: 16px 8px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .val { font-size: 26px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .lib { font-size: 12.5px; color: var(--doux); font-weight: 600; }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: 16px; }
  .carte h2 { font-size: 17px; font-weight: 800; display: flex; gap: 8px; align-items: center; color: var(--accent); }
  ul { margin: 10px 0 0; padding: 0; list-style: none; }
  li { padding: 10px 0; border-top: 1px solid #EEEEE9; font-weight: 700; }
  .note { margin: 20px 4px 0; color: var(--doux); font-size: 14px; text-align: center; line-height: 1.5; }
  .bas { margin-top: 28px; }
</style>
