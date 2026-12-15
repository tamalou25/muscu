<script>
  import { etat } from '../lib/etat.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { volumeParSemaine, listeRecords, volumeSeance } from '../lib/stats.js';
  import { nombre, dateCourte, nomSeance, volumeTexte } from '../lib/format.js';
  import Icone from '../composants/Icone.svelte';

  const d = $derived(etat.d);
  const semaines = $derived(volumeParSemaine(d.seances, new Date(), 8));
  const vmax = $derived(Math.max(1, ...semaines.map((s) => s.volume)));
  const records = $derived(listeRecords(d.seances, PAR_ID).slice(0, 8));
  const historique = $derived([...d.seances].sort((a, b) => b.date.localeCompare(a.date)));
  let tout = $state(false);
  const cetteSemaine = $derived(semaines.at(-1));
  const H = 110;
</script>

<div class="ecran" data-ecran="progres">
  <h1>Progrès</h1>

  {#if d.seances.length === 0}
    <div class="vide carte">
      <Icone nom="courbe" taille={32} />
      <p>Tes séances, tes records et tes courbes apparaîtront ici après ta première séance.</p>
    </div>
  {:else}
    <div class="stats">
      <div class="stat"><span class="val">{d.seances.length}</span><span class="lib">séances</span></div>
      <div class="stat"><span class="val">{cetteSemaine.seances}</span><span class="lib">cette semaine</span></div>
      <div class="stat"><span class="val">{volumeTexte(cetteSemaine.volume)}</span><span class="lib">volume semaine</span></div>
    </div>

    <section class="carte">
      <h2>Volume par semaine</h2>
      <svg class="barres" viewBox="0 0 320 {H + 20}" role="img" aria-label="Volume soulevé sur 8 semaines">
        {#each semaines as s, i}
          {@const h = s.volume ? Math.max(4, (s.volume / vmax) * H) : 2}
          <rect x={i * 40 + 8} y={H - h} width="24" height={h} rx="6" fill={i === semaines.length - 1 ? 'var(--accent)' : s.volume ? 'var(--accent-clair)' : 'var(--bord)'} />
          <text x={i * 40 + 20} y={H + 16} text-anchor="middle">{s.debut.getDate()}/{s.debut.getMonth() + 1}</text>
        {/each}
      </svg>
    </section>

    {#if records.length}
      <section class="carte">
        <h2>Records</h2>
        {#each records as r (r.exId)}
          <a class="ligne" href="#/exercice/{r.exId}" data-record={r.exId}>
            <span class="txt"><strong>{PAR_ID.get(r.exId).nom}</strong><span>{dateCourte(r.date)}</span></span>
            <span class="valeur">{nombre(r.valeur)} {r.enReps ? 'reps' : 'kg'}</span>
            <Icone nom="suivant" />
          </a>
        {/each}
        <p class="note">En kg : max estimé sur 1 répétition.</p>
      </section>
    {/if}

    <section class="carte">
      <h2>Historique</h2>
      {#each tout ? historique : historique.slice(0, 10) as s (s.id)}
        <a class="ligne" href="#/progres/{s.id}" data-historique={s.id}>
          <span class="txt"><strong>{nomSeance(d, s.type)}</strong><span>{dateCourte(s.date)} · {s.exercices.length} exercices</span></span>
          <span class="valeur doux">{volumeTexte(volumeSeance(s))}</span>
          <Icone nom="suivant" />
        </a>
      {/each}
      {#if !tout && historique.length > 10}
        <button class="plus" onclick={() => (tout = true)}>Voir les {historique.length} séances</button>
      {/if}
    </section>
  {/if}
</div>

<style>
  h1 { font-size: 30px; font-weight: 800; margin-bottom: 16px; }
  h2 { font-size: 16px; font-weight: 800; margin-bottom: 10px; }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: 12px; }
  .vide { text-align: center; color: var(--pale); padding: 32px 20px; }
  .vide p { color: var(--doux); margin: 10px 0 0; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .stat { background: var(--carte); border-radius: 20px; box-shadow: var(--ombre); padding: 14px 6px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .val { font-size: 22px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .lib { font-size: 12px; color: var(--doux); font-weight: 600; text-align: center; }
  .barres { width: 100%; height: auto; display: block; }
  .barres text { font-size: 10px; font-weight: 600; fill: var(--pale); }
  .ligne { display: flex; align-items: center; gap: 10px; min-height: 60px; border-top: 1px solid #EEEEE9; text-decoration: none; color: var(--pale); }
  .txt { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .txt strong { color: var(--encre); font-size: 15px; font-weight: 700; }
  .txt span { font-size: 12.5px; color: var(--doux); font-weight: 600; }
  .valeur { color: var(--accent); font-weight: 800; font-size: 15px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .valeur.doux { color: var(--doux); font-size: 14px; }
  .note { margin: 8px 0 0; font-size: 12.5px; color: var(--pale); }
  .plus { width: 100%; min-height: 44px; background: none; border: 0; color: var(--accent); font-weight: 700; }
</style>
