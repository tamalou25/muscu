<script>
  import { slide } from 'svelte/transition';
  import Icone from './Icone.svelte';
  import LigneSerie from './LigneSerie.svelte';
  import { texteConsigne } from '../lib/format.js';

  /** Carte d'un exercice de la séance : développée si active, repliée sinon. */
  let { x, ex, numero, active, fini, sansPoids = false, derniere = null, onactiver, onpoids, onreps, onvalider, onajouter } = $props();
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
        <div transition:slide={{ duration: 180 }}>
          <LigneSerie numero={j + 1} serie={s} {sansPoids} repsVisees={visees(s)} courante={j === courante}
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
    <Icone nom="suivant" />
  </button>
{/if}

<style>
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); margin-top: 12px; display: block; width: 100%; text-align: left; border: 0; }
  .carte-active { padding: 18px 16px 12px; border: 2px solid var(--accent); }
  .tete { display: flex; gap: 12px; align-items: flex-start; }
  .numero { width: 32px; height: 32px; flex: none; border-radius: 50%; background: var(--accent); color: #fff; font-weight: 800; font-size: 14px; display: flex; align-items: center; justify-content: center; }
  .titre { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  h2 { font-size: 20px; font-weight: 800; line-height: 1.2; }
  .consigne { font-size: 14px; color: var(--doux); font-weight: 600; font-variant-numeric: tabular-nums; }
  .badge { align-self: flex-start; display: inline-flex; gap: 4px; align-items: center; font-size: 12.5px; font-weight: 800; color: var(--accent); background: var(--accent-doux); border-radius: 999px; padding: 4px 10px; }
  .info { color: var(--pale); padding: 4px; }
  .aide { margin: 12px 0 4px; font-size: 13.5px; color: var(--doux); line-height: 1.45; }
  .series { margin-top: 8px; }
  .ajouter { margin-top: 4px; width: 100%; min-height: 44px; background: none; border: 0; color: var(--accent); font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center; gap: 6px; }
  .repliee { padding: 14px 16px; display: flex; align-items: center; gap: 12px; color: var(--pale); min-height: 64px; }
  .repliee .numero { background: var(--fond); color: var(--doux); }
  .repliee .numero.ok { background: var(--accent); color: #fff; }
  .repliee strong { color: var(--encre); font-size: 15.5px; font-weight: 700; }
  .repliee.fini strong { color: var(--doux); }
</style>
