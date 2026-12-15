<script>
  import { etat } from '../lib/etat.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { MUSCLES, MATERIEL, isFaisable } from '../lib/catalog.js';
  import { modeReps, maxCourant, record, seancesDe, exoDans } from '../lib/moteur/e1rm.js';
  import { pointsCourbe } from '../lib/stats.js';
  import { nombre, dateCourte } from '../lib/format.js';
  import Photo from '../composants/Photo.svelte';
  import Courbe from '../composants/Courbe.svelte';
  import EnTete from '../composants/EnTete.svelte';

  let { id } = $props();
  const ex = $derived(PAR_ID.get(id));
  const LIB = new Map([...MUSCLES, ...MATERIEL].map((m) => [m.key, m.label]));
  const seances = $derived(etat.d.seances);
  const enReps = $derived(ex ? modeReps(ex) : false);
  const points = $derived(ex ? pointsCourbe(seances, ex) : []);
  const rec = $derived(ex ? record(seances, id, ex) : null);
  const max = $derived(ex && !enReps ? maxCourant(seances, id) : null);
  const historique = $derived(ex ? seancesDe(seances, id).slice(0, 6) : []);
  const faisable = $derived(ex ? isFaisable(ex, etat.d.profil?.materiel ?? []) : false);
</script>

<div class="ecran" data-ecran="fiche">
  {#if !ex}
    <EnTete titre="Exercice introuvable" retour="#/exercices" />
  {:else}
    <EnTete titre={ex.nom} retour="#/exercices/{ex.muscle}" sur={LIB.get(ex.muscle)} />

    <div class="photos">
      <Photo image={ex.image} n={0} taille="100%" alt="{ex.nom} : position de départ" />
      <Photo image={ex.image} n={1} taille="100%" alt="{ex.nom} : position d'arrivée" />
    </div>

    <div class="puces">
      {#each ex.materiel.filter((m) => m !== 'corps') as m}<span class="puce">{LIB.get(m)}</span>{/each}
      {#if ex.materiel.every((m) => m === 'corps')}<span class="puce">Poids du corps</span>{/if}
      {#each ex.secondaires as m}<span class="puce douce">{LIB.get(m)}</span>{/each}
      {#if !faisable}<span class="puce alerte">Matériel manquant</span>{/if}
    </div>

    <section class="carte">
      <h2>Comment faire</h2>
      <ol>
        {#each ex.consignes as c}<li>{c}</li>{/each}
      </ol>
    </section>

    <section class="carte">
      <div class="titre-stats">
        <h2>{enReps ? 'Reps max' : 'Max estimé (1 rep)'}</h2>
        {#if rec !== null}<span class="record">Record {nombre(rec)} {enReps ? 'reps' : 'kg'}</span>{/if}
      </div>
      {#if points.length >= 2}
        <Courbe {points} unite={enReps ? 'reps' : 'kg'} />
        {#if max !== null}<p class="note">Max actuel : <strong>{nombre(max)} kg</strong>, sur tes 3 dernières séances.</p>{/if}
      {:else if points.length === 1}
        <p class="vide">Une séance faite : la courbe apparaît à la prochaine.</p>
      {:else}
        <p class="vide">Pas encore fait. La courbe apparaît après 2 séances.</p>
      {/if}
    </section>

    {#if historique.length}
      <section class="carte">
        <h2>Dernières séances</h2>
        {#each historique as s (s.id)}
          <div class="hist">
            <span class="date">{dateCourte(s.date)}</span>
            <span class="series">{exoDans(s, id).series.map((r) => (enReps ? `${r.reps}` : `${nombre(r.poids)}×${r.reps}`)).join('  ·  ')}</span>
          </div>
        {/each}
      </section>
    {/if}
  {/if}
</div>

<style>
  .photos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .puces { display: flex; flex-wrap: wrap; gap: 6px; margin: 14px 0 4px; }
  .puce { font-size: 12.5px; font-weight: 700; padding: 6px 10px; border-radius: 999px; background: var(--carte); border: 1.5px solid var(--bord); }
  .puce.douce { background: transparent; color: var(--doux); }
  .puce.alerte { color: var(--danger); border-color: var(--danger-bord); }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: 12px; animation: monte var(--d-moyen) var(--courbe-sortie) both; }
  @keyframes monte { from { opacity: 0; transform: translateY(8px); } }
  h2 { font-size: 16px; font-weight: 800; margin-bottom: 10px; }
  ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 15px; line-height: 1.45; }
  li::marker { color: var(--accent); font-weight: 800; }
  .titre-stats { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .record { font-size: 12.5px; font-weight: 800; color: var(--record); background: var(--record-doux); padding: 4px 10px; border-radius: 999px; white-space: nowrap; }
  .note { margin: 10px 0 0; font-size: 13.5px; color: var(--doux); }
  .vide { margin: 0; color: var(--doux); font-size: 14px; padding: 14px; background: var(--creux); border-radius: var(--r-champ); }
  .hist { display: flex; gap: 12px; padding: 10px 0; border-top: 1px solid var(--bord-doux); font-size: 14px; align-items: baseline; }
  .date { width: 88px; flex: none; color: var(--doux); font-weight: 600; font-size: 13px; }
  .series { font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
