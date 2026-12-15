<script>
  import { etat, maj } from '../lib/etat.svelte.js';
  import { seanceDuJour, demarrerSeance, prochainJour, PAR_ID, accepterVariante, refuserVariante } from '../lib/actions.js';
  import { propositionsNouveauCycle } from '../lib/moteur/cycle.js';
  import { EXERCISES } from '../data/exercises.js';
  import { texteConsigne, JOURS_LONGS } from '../lib/format.js';
  import Bouton from '../composants/Bouton.svelte';
  import Icone from '../composants/Icone.svelte';
  import Segments from '../composants/Segments.svelte';

  const d = $derived(etat.d);
  const jour = $derived(seanceDuJour(d, new Date()));
  const prochain = $derived(prochainJour(d.profil, new Date()));
  const N = $derived(d.programme.seances.length);
  const propositions = $derived(
    d.programme.semaine === 1 && d.programme.index === 0 && d.programme.aVarier.length
      ? propositionsNouveauCycle(d.programme, d.seances, EXERCISES, new Set(d.profil.materiel)) : []
  );

  const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const auj = (new Date().getDay() + 6) % 7;
  // Séances faites cette semaine calendaire (lundi → dimanche)
  const faitsSemaine = $derived.by(() => {
    const lundi = new Date(); lundi.setHours(0, 0, 0, 0); lundi.setDate(lundi.getDate() - auj);
    const set = new Set();
    for (const s of d.seances) {
      const t = new Date(s.date);
      if (t >= lundi) set.add((t.getDay() + 6) % 7);
    }
    return set;
  });

  function commencer() {
    maj((x) => demarrerSeance(x, new Date()));
    location.hash = '#/seance';
  }
</script>

<div class="ecran" data-ecran="accueil">
  <p class="sur">Cycle {d.programme.cycle} · Semaine {d.programme.semaine} sur 4{d.programme.semaine === 4 ? ' · récup' : ''}</p>
  <h1>{d.brouillon ? 'Séance en cours' : prochain.aujourdhui ? "Aujourd'hui" : `Prochaine séance : ${JOURS_LONGS[prochain.jour]}`}</h1>

  <div class="semaine" aria-label="Ta semaine">
    {#each LETTRES as l, i}
      {@const prevu = d.profil.jours.includes(i)}
      <div class="j" class:prevu class:fait={faitsSemaine.has(i)} class:auj={i === auj}>
        <span>{l}</span>
        <span class="pastille" aria-hidden="true">{#if faitsSemaine.has(i)}<Icone nom="check" taille={14} epaisseur={3} />{/if}</span>
      </div>
    {/each}
  </div>

  {#if d.brouillon}
    <article class="carte principale">
      <h2>{d.brouillon.nom}</h2>
      <p class="doux">Commencée, tes séries sont sauvegardées.</p>
      <Bouton variante="principal" large onclick={() => (location.hash = '#/seance')}>Reprendre la séance</Bouton>
    </article>
  {:else}
    {#if jour.reprise}
      <div class="info"><Icone nom="info" /> <span>Plus de 2 semaines sans séance : on reprend à −10 % pour repartir en douceur.</span></div>
    {/if}
    <article class="carte principale">
      <div class="tete">
        <div>
          <p class="sur">Séance {d.programme.index + 1} sur {N} de la semaine</p>
          <h2>{jour.seance.nom}</h2>
        </div>
        <span class="duree"><Icone nom="chrono" taille={16} /> {d.profil.duree} min</span>
      </div>
      <ul>
        {#each [...jour.prescriptions] as [id, p] (id)}
          <li>
            <span class="nom">{PAR_ID.get(id).nom}</span>
            <span class="consigne" class:test={p.mode === 'test'}>{texteConsigne(p)}</span>
          </li>
        {/each}
      </ul>
      <Bouton variante="sombre" large onclick={commencer}>Commencer la séance</Bouton>
    </article>
  {/if}

  {#if propositions.length}
    <section class="carte">
      <h3>Nouveau cycle : on varie ?</h3>
      <p class="doux">Ces exercices stagnent depuis 3 séances. Une variante relance souvent la progression.</p>
      {#each propositions as pr (pr.ancien)}
        <div class="prop">
          <p><s>{PAR_ID.get(pr.ancien).nom}</s><br /><strong>{PAR_ID.get(pr.nouveau).nom}</strong></p>
          <div class="ligne-btn">
            <Bouton petit variante="principal" onclick={() => maj((x) => accepterVariante(x, pr.cle, pr.ancien, pr.nouveau))}>Changer</Bouton>
            <Bouton petit onclick={() => maj((x) => refuserVariante(x, pr.ancien))}>Garder</Bouton>
          </div>
        </div>
      {/each}
    </section>
  {/if}

  <section>
    <h3 class="titre-section">Le programme</h3>
    <Segments etats={[1, 2, 3, 4].map((s) => (s < d.programme.semaine ? 'fait' : s === d.programme.semaine ? 'actif' : 'a-faire'))} label="Semaine {d.programme.semaine} sur 4" />
    <div class="seances-prog">
      {#each d.programme.seances as s, i}
        <div class="mini" class:courante={i === d.programme.index}>
          <span>{s.nom}</span><span class="doux">{s.exercices.length} exos</span>
        </div>
      {/each}
    </div>
  </section>
</div>

<style>
  .sur { margin: 0 0 4px; font-size: 13px; font-weight: 700; color: var(--doux); }
  h1 { font-size: 30px; font-weight: 800; line-height: 1.15; }
  h2 { font-size: 24px; font-weight: 800; }
  h3 { font-size: 17px; font-weight: 800; margin: 0 0 6px; }
  .doux { color: var(--doux); margin: 4px 0 14px; font-size: 15px; }
  .carte { background: var(--carte); border-radius: var(--r-carte); padding: 18px; box-shadow: var(--ombre); margin-top: 16px; }
  .principale { padding: 20px; }
  .tete { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .duree { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: var(--doux); background: var(--fond); border-radius: 999px; padding: 6px 10px; white-space: nowrap; }
  ul { list-style: none; margin: 14px 0 18px; padding: 0; }
  li { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 48px; border-top: 1px solid #EEEEE9; }
  .nom { font-weight: 700; font-size: 15px; }
  .consigne { font-size: 14px; color: var(--doux); font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .consigne.test { color: var(--accent); background: var(--accent-doux); padding: 4px 10px; border-radius: 999px; font-size: 12.5px; font-weight: 800; }

  .semaine { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-top: 18px; }
  .j { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; color: var(--pale); }
  .j.auj { color: var(--encre); }
  .pastille { width: 34px; height: 34px; border-radius: 50%; border: 1.5px dashed transparent; display: flex; align-items: center; justify-content: center; }
  .j.prevu .pastille { border-color: var(--bord); background: var(--carte); border-style: solid; }
  .j.auj.prevu .pastille { border-color: var(--accent); border-width: 2px; }
  .j.fait .pastille { background: var(--accent); border-color: var(--accent); color: #fff; }

  .info { display: flex; gap: 10px; align-items: flex-start; margin-top: 16px; padding: 12px 14px; background: var(--accent-doux); color: #1E3A8A; border-radius: 14px; font-size: 14px; font-weight: 600; }
  .prop { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid #EEEEE9; }
  .prop p { margin: 0; font-size: 14px; }
  .prop s { color: var(--pale); }
  .ligne-btn { display: flex; gap: 8px; }
  .titre-section { margin: 28px 0 10px; }
  .seances-prog { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
  .mini { background: var(--carte); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; font-weight: 700; font-size: 14px; border: 1.5px solid transparent; }
  .mini .doux { margin: 0; font-size: 13px; font-weight: 600; }
  .mini.courante { border-color: var(--accent); }
</style>
