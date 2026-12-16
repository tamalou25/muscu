<script>
  import { etat } from '../lib/etat.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { atteintLe } from '../lib/objectifs.js';
  import LigneObjectif from './LigneObjectif.svelte';
  import Icone from './Icone.svelte';

  /** Widget « Mes objectifs » : objectifs en cours, puis ceux atteints (repliés). */
  let { onnouveau, onmodifier } = $props();
  const d = $derived(etat.d);
  const liste = $derived((d.objectifs ?? []).filter((o) => PAR_ID.has(o.exId)));
  const enCours = $derived(liste.filter((o) => !atteintLe(d.seances, o)));
  const atteints = $derived(liste.filter((o) => atteintLe(d.seances, o)).sort((a, b) => atteintLe(d.seances, b).localeCompare(atteintLe(d.seances, a))));
  let voirAtteints = $state(false);
</script>

<section class="carte" data-objectifs>
  <div class="titre-carte">
    <h2>Mes objectifs</h2>
    {#if liste.length}
      <button class="ajout" onclick={onnouveau} aria-label="Nouvel objectif"><Icone nom="plus" taille={18} epaisseur={2.5} /></button>
    {/if}
  </div>

  {#if !liste.length}
    <div class="vide">
      <p><span class="pastille" aria-hidden="true"><Icone nom="cible" taille={22} /></span>
        <span>Choisis une charge à battre, par exemple 30&nbsp;kg&nbsp;×&nbsp;8 au développé couché. Je te montre où tu en es et quand tu devrais y arriver.</span></p>
      <button class="lancer" onclick={onnouveau}>Fixer un objectif</button>
    </div>
  {:else}
    {#each enCours as o (o.id)}
      <LigneObjectif objectif={o} ex={PAR_ID.get(o.exId)} seances={d.seances} onmodifier={() => onmodifier(o)} />
    {/each}
    {#if !enCours.length}
      <p class="tous">Tous tes objectifs sont atteints. Fixe le prochain.</p>
    {/if}
    {#if atteints.length}
      <button class="replie" aria-expanded={voirAtteints} onclick={() => (voirAtteints = !voirAtteints)}>
        <span class="ok" aria-hidden="true"><Icone nom="check" taille={14} epaisseur={3} /></span>
        {atteints.length} atteint{atteints.length > 1 ? 's' : ''}
        <span class="chevron" class:ouvert={voirAtteints}><Icone nom="bas" taille={16} /></span>
      </button>
      {#if voirAtteints}
        {#each atteints as o (o.id)}
          <LigneObjectif objectif={o} ex={PAR_ID.get(o.exId)} seances={d.seances} onmodifier={() => onmodifier(o)} />
        {/each}
      {/if}
    {/if}
  {/if}
</section>

<style>
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: var(--e-3); }
  .titre-carte { display: flex; justify-content: space-between; align-items: center; gap: var(--e-2); margin-bottom: 4px; }
  h2 { font-size: var(--t-base); font-weight: var(--g-noir); }
  .ajout { width: 36px; height: 36px; border-radius: 50%; border: 0; background: var(--accent-doux); color: var(--accent-fort); display: flex; align-items: center; justify-content: center; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .ajout:active { transform: scale(.9); }
  .vide { display: flex; flex-direction: column; align-items: flex-start; gap: var(--e-3); padding-top: var(--e-2); }
  .vide p { margin: 0; display: flex; gap: var(--e-3); align-items: flex-start; color: var(--doux); font-size: var(--t-corps); line-height: 1.45; }
  .pastille { flex: none; width: 44px; height: 44px; border-radius: 50%; background: var(--accent-doux); color: var(--accent); display: flex; align-items: center; justify-content: center; }
  .lancer { min-height: 46px; padding: 0 var(--e-5); border-radius: var(--r-bouton); border: 0; background: var(--accent); color: var(--sur-accent); font-weight: var(--g-noir); transition: transform var(--d-rapide) var(--courbe-sortie); }
  .lancer:active { transform: var(--appui); }
  .tous { margin: var(--e-2) 0; color: var(--doux); font-size: var(--t-corps); }
  .replie { width: 100%; min-height: 48px; display: flex; align-items: center; gap: var(--e-2); border: 0; border-top: 1px solid var(--bord-doux); background: none; color: var(--doux); font-weight: var(--g-fort); font-size: var(--t-petit); padding: 0; }
  .ok { width: 22px; height: 22px; border-radius: 50%; background: var(--ok-doux); color: var(--ok); display: flex; align-items: center; justify-content: center; }
  .chevron { margin-left: auto; display: flex; transition: transform var(--d-moyen) var(--courbe-sortie); }
  .chevron.ouvert { transform: rotate(180deg); }
</style>
