<script>
  import { slide } from 'svelte/transition';
  import { duree } from '../lib/mouvement.js';
  import Icone from './Icone.svelte';
  import LigneSerie from './LigneSerie.svelte';
  import { texteConsigne } from '../lib/format.js';

  /** Carte d'un exercice de la séance : développée si active, repliée sinon. */
  let { x, ex, numero, active, fini, sansPoids = false, derniere = null, recordIndex = -1, texteRecord = null, onactiver, onpoids, onreps, onvalider, onajouter } = $props();
  const p = $derived(x.prescription);
  const test = $derived(p.mode === 'test');
  const faites = $derived(x.series.filter((s) => s.fait).length);
  const courante = $derived(x.series.findIndex((s) => !s.fait));
  const visees = (s) => (test ? '' : `${p.reps}${s.aFond ? '+' : ''}`);
</script>

{#if active}
  <article class="carte carte-active" data-ex={x.exId}>
    <div class="tete">
      <span class="numero">{numero}</span>
      <div class="titre">
        <h2>{ex.nom}</h2>
        {#if test}
          <span class="badge"><Icone nom="cible" taille={14} /> Séance test</span>
        {:else}
          <span class="consigne">{texteConsigne(p)}</span>
        {/if}
      </div>
      <a class="info" href="#/exercice/{ex.id}" aria-label="Fiche de l'exercice"><Icone nom="info" /></a>
    </div>
    {#if test}
      <p class="aide">
        {#if sansPoids}Une seule série : fais le maximum de reps propres.{:else}Commence léger, 10 à 15 reps. Je te propose la charge suivante après chaque série, jusqu'à ce que ça devienne dur (moins de 10 reps).{/if}
      </p>
    {:else if derniere}
      <p class="aide">Dernière fois : {derniere}</p>
    {/if}
    <div class="series">
      {#each x.series as s, j (j)}
        <div transition:slide={{ duration: duree(200) }}>
          <LigneSerie numero={j + 1} serie={s} {sansPoids} repsVisees={visees(s)} courante={j === courante} record={j === recordIndex ? texteRecord : null}
            onpoids={(v) => onpoids(j, v)} onreps={(v) => onreps(j, v)} onvalider={() => onvalider(j)} />
        </div>
      {/each}
    </div>
    {#if !test}
      <button class="ajouter" onclick={onajouter}><Icone nom="plus" taille={16} /> Ajouter une série</button>
    {/if}
  </article>
{:else}
  <button class="carte repliee" class:fini data-ex={x.exId} onclick={onactiver}>
    <span class="numero" class:ok={fini}>{#if fini}<Icone nom="check" taille={16} epaisseur={3} />{:else}{numero}{/if}</span>
    <span class="titre">
      <strong>{ex.nom}</strong>
      <span class="consigne">{test ? 'Séance test' : texteConsigne(p)}{faites ? ` · ${faites} faite${faites > 1 ? 's' : ''}` : ''}</span>
    </span>
    {#if recordIndex >= 0}<span class="trophee" role="img" aria-label="Nouveau record"><Icone nom="trophee" taille={16} /></span>{/if}
    <Icone nom="suivant" />
  </button>
{/if}

<style>
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); margin-top: var(--e-3); display: block; width: 100%; text-align: left; border: 0; color: inherit; }
  .carte-active { padding: 18px var(--e-4) var(--e-3); box-shadow: 0 0 0 2px var(--accent), var(--ombre); animation: entree var(--d-moyen) var(--courbe-sortie); }
  @keyframes entree { from { transform: scale(.985); opacity: .6; } }
  .tete { display: flex; gap: var(--e-3); align-items: flex-start; }
  .numero { width: 32px; height: 32px; flex: none; border-radius: 50%; background: var(--accent); color: var(--sur-accent); font-weight: var(--g-noir); font-size: 14px; display: flex; align-items: center; justify-content: center; transition: background-color var(--d-moyen) ease; }
  .titre { flex: 1; display: flex; flex-direction: column; gap: var(--e-1); min-width: 0; }
  h2 { font-size: var(--t-titre-3); font-weight: var(--g-noir); line-height: 1.2; }
  .consigne { font-size: 14px; color: var(--doux); font-weight: var(--g-normal); font-variant-numeric: tabular-nums; }
  .badge { align-self: flex-start; display: inline-flex; gap: var(--e-1); align-items: center; font-size: 12.5px; font-weight: var(--g-noir); color: var(--accent-fort); background: var(--accent-doux); border-radius: var(--r-pilule); padding: var(--e-1) 10px; }
  .info { color: var(--pale); padding: var(--e-1); border-radius: 50%; }
  .aide { margin: var(--e-3) 0 var(--e-1); font-size: var(--t-petit); color: var(--doux); line-height: 1.45; }
  .series { margin-top: var(--e-2); }
  .ajouter { margin-top: var(--e-1); width: 100%; min-height: 44px; background: none; border: 0; border-radius: var(--r-champ); color: var(--accent); font-weight: var(--g-fort); font-size: 14px; display: flex; align-items: center; justify-content: center; gap: 6px; transition: background-color var(--d-rapide) ease; }
  .ajouter:active { background: var(--accent-doux); }
  .repliee { padding: 14px var(--e-4); display: flex; align-items: center; gap: var(--e-3); color: var(--pale); min-height: 64px; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .repliee:active { transform: var(--appui); }
  .repliee .numero { background: var(--creux); color: var(--doux); }
  .repliee .numero.ok { background: var(--ok); color: var(--carte); }
  .repliee strong { color: var(--encre); font-size: 15.5px; font-weight: var(--g-fort); }
  .repliee.fini strong { color: var(--doux); }
  .trophee { width: 30px; height: 30px; flex: none; border-radius: 50%; background: var(--record-doux); color: var(--record); display: flex; align-items: center; justify-content: center; }
</style>
