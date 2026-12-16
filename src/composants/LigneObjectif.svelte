<script>
  import { modeReps } from '../lib/moteur/e1rm.js';
  import { progression, estimation, atteintLe } from '../lib/objectifs.js';
  import { nombre } from '../lib/format.js';
  import Icone from './Icone.svelte';

  /** Un objectif : barre de progression, meilleure série, date estimée. Touché : modifier. */
  let { objectif, ex, seances, avecNom = true, onmodifier } = $props();
  const enReps = $derived(modeReps(ex));
  const cible = (s) => (enReps ? `${s.reps} reps` : `${nombre(s.poids)} kg × ${s.reps}`);
  const fait = $derived(atteintLe(seances, objectif));
  const p = $derived(progression(seances, objectif, ex));
  const e = $derived(fait ? null : estimation(seances, objectif, ex, new Date()));
  const quand = $derived.by(() => {
    if (!e) return '';
    if (e.type === 'proche') return 'Tout proche : tente-le à ta prochaine séance';
    if (e.type === 'lointain') return 'Plus d’un an à ce rythme';
    if (e.type === 'date') return `Vers le ${e.date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}, à ce rythme`;
    return p.meilleure ? 'Encore quelques séances pour estimer une date' : 'Pas encore fait';
  });
  const pct = $derived(Math.round(p.ratio * 100));
</script>

<button class="objectif" class:fait data-objectif={objectif.id} onclick={onmodifier}
  aria-label="{avecNom ? `${ex.nom}, ` : ''}objectif {cible(objectif)}, {fait ? 'atteint' : `${pct} %`}. Modifier">
  <span class="tete">
    {#if avecNom}<strong class="nom">{ex.nom}</strong>{/if}
    <span class="cible"><Icone nom={fait ? 'check' : 'cible'} taille={15} epaisseur={fait ? 3 : 2} /> {cible(objectif)}</span>
  </span>
  {#if fait}
    <span class="pied">Atteint le {new Date(fait).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</span>
  {:else}
    <span class="ligne-barre">
      <span class="piste" aria-hidden="true"><span class="plein" style="--p: {Math.max(p.ratio, 0.02)}"></span></span>
      <span class="pct">{pct} %</span>
    </span>
    <span class="pied">
      {#if p.meilleure}<span>Ta meilleure : {cible(p.meilleure)}</span>{/if}
      <span class="quand">{quand}</span>
    </span>
  {/if}
</button>

<style>
  .objectif { display: flex; flex-direction: column; gap: var(--e-2); width: 100%; text-align: left; border: 0; background: none; color: inherit; padding: 14px 0; border-top: 1px solid var(--bord-doux); border-radius: 0; transition: background-color var(--d-rapide) ease; }
  .objectif:active { background: var(--creux); }
  .tete { display: flex; justify-content: space-between; align-items: baseline; gap: var(--e-3); }
  .nom { font-size: var(--t-corps); font-weight: var(--g-fort); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cible { display: inline-flex; align-items: center; gap: 5px; flex: none; font-weight: var(--g-noir); color: var(--accent); font-size: var(--t-corps); }
  .fait .cible { color: var(--ok); }
  .ligne-barre { display: flex; align-items: center; gap: var(--e-3); }
  .piste { flex: 1; height: 10px; border-radius: 5px; background: var(--creux); overflow: hidden; }
  .plein { display: block; height: 100%; width: calc(var(--p) * 100%); border-radius: 5px; background: linear-gradient(90deg, var(--accent-clair), var(--accent)); animation: remplit 900ms var(--courbe-sortie) both; }
  @keyframes remplit { from { width: 0; } }
  .pct { font-size: var(--t-petit); font-weight: var(--g-noir); font-variant-numeric: tabular-nums; min-width: 3.2em; text-align: right; }
  .pied { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px var(--e-3); font-size: 12.5px; color: var(--doux); font-weight: var(--g-normal); }
  .quand { color: var(--encre); font-weight: var(--g-fort); }
</style>
