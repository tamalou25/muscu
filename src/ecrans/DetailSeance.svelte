<script>
  import { etat, maj } from '../lib/etat.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { modeReps } from '../lib/moteur/e1rm.js';
  import { supprimerSeance, restaurerSeance, volumeSeance } from '../lib/stats.js';
  import { nombre, dateLongue, nomSeance, volumeTexte } from '../lib/format.js';
  import Bouton from '../composants/Bouton.svelte';
  import Feuille from '../composants/Feuille.svelte';
  import EnTete from '../composants/EnTete.svelte';
  import Icone from '../composants/Icone.svelte';
  import { toast } from '../composants/Toast.svelte';

  let { id } = $props();
  const s = $derived(etat.d.seances.find((x) => x.id === id));
  let confirmer = $state(false);
  const RIR = { 0: 'à la limite', 1: '1 – 2 reps en réserve', 3: '3 reps ou plus en réserve' };

  function supprimer() {
    confirmer = false;
    const retire = maj((d) => supprimerSeance(d, id));
    location.hash = '#/progres';
    toast('Séance supprimée', { label: 'Annuler', fn: () => maj((d) => restaurerSeance(d, retire)) }, 6000);
  }
</script>

<div class="ecran" data-ecran="detail">
  {#if !s}
    <EnTete titre="Séance introuvable" retour="#/progres" />
  {:else}
    <EnTete titre={nomSeance(etat.d, s.type)} retour="#/progres" sur={dateLongue(s.date)} />
    <div class="resume">
      {#if s.programme}<span>Cycle {s.programme.cycle} · Semaine {s.programme.semaine}</span>{/if}
      <span>{s.exercices.reduce((t, x) => t + x.series.length, 0)} séries</span>
      <span>{volumeTexte(volumeSeance(s))}</span>
    </div>

    {#each s.exercices as x}
      {@const ex = PAR_ID.get(x.exId)}
      <section class="carte">
        <a class="titre" href="#/exercice/{x.exId}">
          <strong>{ex?.nom ?? x.exId}</strong>
          {#if x.test}<span class="badge">Test</span>{/if}
          <Icone nom="suivant" taille={18} />
        </a>
        <div class="series">
          {#each x.series as r, j}
            <span class="serie"><em>{j + 1}</em>{ex && modeReps(ex) ? `${r.reps} reps` : `${nombre(r.poids)} kg × ${r.reps}`}{r.aFond ? ' ⚡' : ''}</span>
          {/each}
        </div>
        {#if x.rir !== null && x.rir !== undefined}<p class="rir">Ressenti : {RIR[x.rir]}</p>{/if}
      </section>
    {/each}

    <div class="bas">
      <Bouton variante="danger" large onclick={() => (confirmer = true)}><Icone nom="poubelle" taille={18} /> Supprimer la séance</Bouton>
    </div>

    <Feuille ouverte={confirmer} titre="Supprimer cette séance ?" onfermer={() => (confirmer = false)}>
      <p class="texte">Elle ne comptera plus dans tes records ni dans le calcul des charges.</p>
      <div class="pile">
        <Bouton variante="danger" large onclick={supprimer}>Supprimer</Bouton>
        <Bouton variante="fantome" large onclick={() => (confirmer = false)}>Garder</Bouton>
      </div>
    </Feuille>
  {/if}
</div>

<style>
  .resume { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
  .resume span { font-size: 12.5px; font-weight: 700; padding: 6px 10px; border-radius: 999px; background: var(--carte); color: var(--doux); }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 16px 18px; margin-top: 12px; }
  .titre { display: flex; align-items: center; gap: 8px; text-decoration: none; color: var(--pale); }
  .titre strong { flex: 1; color: var(--encre); font-size: 16px; font-weight: 800; }
  .badge { font-size: 11px; font-weight: 800; color: var(--accent-fort); background: var(--accent-doux); border-radius: 999px; padding: 3px 8px; }
  .series { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .serie { font-size: 14px; font-weight: 700; background: var(--creux); border-radius: 10px; padding: 7px 10px; font-variant-numeric: tabular-nums; }
  .serie em { font-style: normal; color: var(--pale); margin-right: 6px; font-size: 12px; }
  .rir { margin: 10px 0 0; font-size: 13px; color: var(--doux); }
  .bas { margin-top: 24px; }
  .texte { margin: -6px 0 18px; color: var(--doux); }
  .pile { display: flex; flex-direction: column; gap: 8px; }
</style>
