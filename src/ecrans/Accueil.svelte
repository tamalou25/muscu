<script>
  import { etat, maj } from '../lib/etat.svelte.js';
  import { seanceDuJour, demarrerSeance, prochainJour, PAR_ID, accepterVariante, refuserVariante } from '../lib/actions.js';
  import { propositionsNouveauCycle } from '../lib/moteur/cycle.js';
  import { EXERCISES } from '../data/exercises.js';
  import { texteConsigne, JOURS_LONGS, nombre, volumeTexte } from '../lib/format.js';
  import { volumeParSemaine, listeRecords, seriesParMuscle, niveauSeries, serieSemaines } from '../lib/stats.js';
  import { widgets } from '../lib/ui.svelte.js';
  import Bouton from '../composants/Bouton.svelte';
  import Icone from '../composants/Icone.svelte';
  import Segments from '../composants/Segments.svelte';
  import Nombre from '../composants/Nombre.svelte';
  import Corps from '../composants/Corps.svelte';
  import FeuillePersonnaliser from '../composants/FeuillePersonnaliser.svelte';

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
  const lundi = (() => { const l = new Date(); l.setHours(0, 0, 0, 0); l.setDate(l.getDate() - auj); return l; })();
  // Séances faites cette semaine calendaire (lundi → dimanche)
  const faitsSemaine = $derived.by(() => {
    const set = new Set();
    for (const s of d.seances) {
      const t = new Date(s.date);
      if (t >= lundi) set.add((t.getDay() + 6) % 7);
    }
    return set;
  });
  const nbSemaine = $derived(d.seances.filter((s) => new Date(s.date) >= lundi).length);
  const objectif = $derived(Math.max(1, d.profil.jours.length));
  const R = 30, C = 2 * Math.PI * R;
  const serie = $derived(serieSemaines(d.seances, new Date()));
  const semainesTxt = (n) => `${n} semaine${n > 1 ? 's' : ''} d'affilée`;

  const semaines = $derived(volumeParSemaine(d.seances, new Date(), 4));
  const vmax = $derived(Math.max(1, ...semaines.map((s) => s.volume)));
  const dernierRecord = $derived(listeRecords(d.seances, PAR_ID)[0] ?? null);
  const NIV = ['var(--corps-muscle)', 'var(--niv-1)', 'var(--niv-2)', 'var(--niv-3)', 'var(--niv-4)', 'var(--niv-5)'];
  const series = $derived(seriesParMuscle(d.seances, PAR_ID, lundi));
  const couleursCorps = $derived(Object.fromEntries(Object.entries(series).map(([m, n]) => [m, NIV[niveauSeries(n)]])));
  const musclesTravailles = $derived(Object.values(series).filter((n) => n > 0).length);

  const dateDuJour = new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  let personnaliser = $state(false);
  const blocs = $derived(widgets('accueil').filter((w) => w.visible));

  function commencer() {
    maj((x) => demarrerSeance(x, new Date()));
    location.hash = '#/seance';
  }
</script>

<div class="ecran" data-ecran="accueil">
  <header>
    <div>
      <p class="surtitre">{dateDuJour}</p>
      <p class="cycle">Cycle {d.programme.cycle}, semaine {d.programme.semaine} sur 4{d.programme.semaine === 4 ? ' (récupération)' : ''}</p>
    </div>
    <button class="rond" aria-label="Personnaliser l'accueil" onclick={() => (personnaliser = true)}><Icone nom="grille" /></button>
  </header>
  <h1 class="titre-ecran">{d.brouillon ? 'Séance en cours' : prochain.aujourdhui ? "Aujourd'hui" : `Prochaine séance : ${JOURS_LONGS[prochain.jour]}`}</h1>

  {#each blocs as w (w.id)}
    {#if w.id === 'semaine'}
      <section class="carte semaine-carte">
        <div class="anneau" role="img" aria-label="{nbSemaine} séance{nbSemaine > 1 ? 's' : ''} sur {objectif} cette semaine">
          <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
            <circle cx="38" cy="38" r={R} class="piste" />
            <circle cx="38" cy="38" r={R} class="plein" stroke-dasharray={C} stroke-dashoffset={C * (1 - Math.min(1, nbSemaine / objectif))} transform="rotate(-90 38 38)" />
          </svg>
          <span class="compte" aria-hidden="true"><strong><Nombre valeur={nbSemaine} /></strong>/{objectif}</span>
        </div>
        <div class="semaine" aria-label="Ta semaine">
          {#each LETTRES as l, i}
            {@const prevu = d.profil.jours.includes(i)}
            <div class="j" class:prevu class:fait={faitsSemaine.has(i)} class:auj={i === auj}>
              <span>{l}</span>
              <span class="pastille" aria-hidden="true">{#if faitsSemaine.has(i)}<Icone nom="check" taille={14} epaisseur={3} />{/if}</span>
            </div>
          {/each}
        </div>
        <p class="serie" class:active={serie.actuelle > 0} data-serie>
          <span class="flamme" aria-hidden="true"><Icone nom="flamme" taille={18} /></span>
          <span class="serie-txt">
            {#if serie.actuelle > 0}
              <strong>{semainesTxt(serie.actuelle)}</strong>
              <span>{serie.cetteSemaine ? (serie.record > serie.actuelle ? `Ta meilleure série : ${serie.record} semaines` : 'Ta meilleure série') : 'Une séance cette semaine pour la prolonger'}</span>
            {:else}
              <span>{serie.record ? `Série à relancer, ta meilleure : ${semainesTxt(serie.record).replace(" d'affilée", '')}` : 'Une séance cette semaine lance ta série'}</span>
            {/if}
          </span>
        </p>
      </section>
    {:else if w.id === 'seance'}
      {#if d.brouillon}
        <article class="principale heros">
          <p class="surtitre">En cours</p>
          <h2>{d.brouillon.nom}</h2>
          <p class="doux">Commencée, tes séries sont sauvegardées.</p>
          <Bouton variante="blanc" large onclick={() => (location.hash = '#/seance')}>Reprendre la séance <Icone nom="fleche" /></Bouton>
        </article>
      {:else}
        {#if jour.reprise}
          <div class="info"><Icone nom="info" /> <span>Plus de 2 semaines sans séance : on reprend à −10 % pour repartir en douceur.</span></div>
        {/if}
        <article class="principale heros">
          <div class="tete">
            <div>
              <p class="surtitre">Séance {d.programme.index + 1} sur {N} de la semaine</p>
              <h2>{jour.seance.nom}</h2>
            </div>
            <span class="duree"><Icone nom="chrono" taille={16} /> {d.profil.duree} min</span>
          </div>
          <ul>
            {#each [...jour.prescriptions] as [id, p], k (id)}
              <li style="animation-delay: {k * 40}ms">
                <span class="nom">{PAR_ID.get(id).nom}</span>
                <span class="consigne" class:test={p.mode === 'test'}>{texteConsigne(p)}</span>
              </li>
            {/each}
          </ul>
          <Bouton variante="blanc" large onclick={commencer}>Commencer la séance <Icone nom="fleche" /></Bouton>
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
    {:else if w.id === 'chiffres'}
      <div class="tuiles">
        {#if dernierRecord}
          <a class="tuile record" href="#/exercice/{dernierRecord.exId}">
            <span class="tuile-tete"><Icone nom="trophee" taille={16} /> Record</span>
            <strong class="chiffre-tuile"><Nombre valeur={dernierRecord.valeur} format={nombre} /> <small>{dernierRecord.enReps ? 'reps' : 'kg'}</small></strong>
            <span class="tuile-pied">{PAR_ID.get(dernierRecord.exId).nom}</span>
          </a>
        {:else}
          <div class="tuile record vide">
            <span class="tuile-tete"><Icone nom="trophee" taille={16} /> Record</span>
            <span class="tuile-pied">Ton premier record arrive après ta première séance.</span>
          </div>
        {/if}
        <div class="tuile volume">
          <span class="tuile-tete">Volume semaine</span>
          <strong class="chiffre-tuile">{volumeTexte(semaines.at(-1).volume)}</strong>
          <span class="mini-barres" aria-hidden="true">
            {#each semaines as s, i}
              <span class:der={i === semaines.length - 1} style="height: {s.volume ? Math.max(12, (s.volume / vmax) * 100) : 8}%; animation-delay: {i * 60}ms"></span>
            {/each}
          </span>
        </div>
      </div>
    {:else if w.id === 'corps'}
      <section class="carte">
        <div class="titre-carte">
          <h3>Muscles travaillés</h3>
          <span class="petit-doux">{musclesTravailles ? `${musclesTravailles} cette semaine` : 'rien encore cette semaine'}</span>
        </div>
        <div class="corps-mini">
          <Corps couleurs={couleursCorps} label="Muscles travaillés cette semaine" />
        </div>
      </section>
    {:else if w.id === 'programme'}
      <section class="bloc-programme">
        <div class="titre-carte">
          <h3>Le programme</h3>
          <span class="petit-doux">Semaine {d.programme.semaine}/4</span>
        </div>
        <Segments etats={[1, 2, 3, 4].map((s) => (s < d.programme.semaine ? 'fait' : s === d.programme.semaine ? 'actif' : 'a-faire'))} label="Semaine {d.programme.semaine} sur 4" />
        <div class="seances-prog">
          {#each d.programme.seances as s, i}
            <div class="mini" class:courante={i === d.programme.index}>
              <span>{s.nom}</span><span class="petit-doux">{s.exercices.length} exos</span>
            </div>
          {/each}
        </div>
      </section>
    {/if}
  {/each}
</div>

<FeuillePersonnaliser onglet="accueil" titre="Personnaliser l'accueil" ouverte={personnaliser} onfermer={() => (personnaliser = false)} />

<style>
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--e-3); }
  .cycle { margin: 2px 0 var(--e-1); font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); }
  .rond { width: 44px; height: 44px; flex: none; border-radius: 50%; border: 0; background: var(--carte); box-shadow: var(--ombre); color: var(--encre); display: flex; align-items: center; justify-content: center; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rond:active { transform: scale(.92); }
  h2 { font-size: var(--t-titre-2); font-weight: var(--g-noir); margin-top: 2px; }
  h3 { font-size: var(--t-sous-titre); font-weight: var(--g-noir); margin: 0 0 6px; }
  .doux { color: var(--doux); margin: var(--e-1) 0 14px; font-size: var(--t-corps); }
  .petit-doux { color: var(--doux); font-size: var(--t-petit); font-weight: var(--g-normal); }
  .carte { background: var(--carte); border-radius: var(--r-carte); padding: 18px; box-shadow: var(--ombre); margin-top: var(--e-4); }
  .principale { border-radius: var(--r-carte); padding: var(--e-5); margin-top: var(--e-4); }
  .principale h2 { font-size: 30px; letter-spacing: -.03em; }
  .principale .duree { color: var(--sur-heros); }
  .tete { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--e-3); }
  .duree { display: inline-flex; align-items: center; gap: var(--e-1); font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); background: var(--creux); border-radius: var(--r-pilule); padding: 6px 10px; white-space: nowrap; }
  ul { list-style: none; margin: 14px 0 18px; padding: 0; }
  li { display: flex; justify-content: space-between; align-items: center; gap: var(--e-3); min-height: 48px; border-top: 1px solid var(--bord-doux); animation: glisse var(--d-moyen) var(--courbe-sortie) both; }
  @keyframes glisse { from { opacity: 0; transform: translateY(6px); } }
  .nom { font-weight: var(--g-fort); font-size: var(--t-corps); }
  .consigne { font-size: 14px; color: var(--doux); font-weight: var(--g-normal); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .consigne.test { color: var(--accent-fort); background: var(--accent-doux); padding: var(--e-1) 10px; border-radius: var(--r-pilule); font-size: 12.5px; font-weight: var(--g-noir); }

  .semaine-carte { display: flex; flex-wrap: wrap; align-items: center; gap: var(--e-4); padding: var(--e-4); }
  .serie { flex-basis: 100%; display: flex; align-items: center; gap: var(--e-3); margin: 0; padding-top: var(--e-3); border-top: 1px solid var(--bord-doux); font-size: var(--t-petit); color: var(--doux); }
  .flamme { width: 40px; height: 40px; flex: none; border-radius: 50%; background: var(--creux); color: var(--pale); display: flex; align-items: center; justify-content: center; }
  .serie.active .flamme { background: var(--record-doux); color: var(--record); animation: braise 2.4s ease-in-out infinite; }
  @keyframes braise { 50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--record) 14%, transparent); } }
  .flamme :global(svg) { width: 22px; height: 22px; }
  .serie strong { color: var(--encre); font-weight: var(--g-noir); font-size: var(--t-corps); }
  .serie.active strong { color: var(--record); }
  .serie-txt { display: flex; flex-direction: column; line-height: 1.3; }
  .anneau { position: relative; width: 76px; height: 76px; flex: none; }
  .anneau .piste { fill: none; stroke: var(--creux); stroke-width: 8; }
  .anneau .plein { fill: none; stroke: var(--accent); stroke-width: 8; stroke-linecap: round; transition: stroke-dashoffset 900ms var(--courbe-sortie); animation: remplit 900ms var(--courbe-sortie) both; }
  @keyframes remplit { from { stroke-dashoffset: 188.5; } }
  .compte { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-weight: var(--g-noir); color: var(--doux); font-size: 14px; font-variant-numeric: tabular-nums; }
  .compte strong { font-size: 24px; color: var(--encre); letter-spacing: -.03em; }
  .semaine { flex: 1; display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
  .j { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: var(--t-legende); font-weight: var(--g-noir); color: var(--pale); }
  .j.auj { color: var(--encre); }
  .pastille { width: 30px; height: 30px; border-radius: 50%; border: 1.5px dashed transparent; display: flex; align-items: center; justify-content: center; transition: background-color var(--d-moyen) ease; }
  .j.prevu .pastille { border-color: var(--bord); background: var(--creux); border-style: solid; }
  .j.auj.prevu .pastille { border-color: var(--accent); border-width: 2px; background: var(--carte); }
  .j.fait .pastille { background: var(--accent); border-color: var(--accent); color: var(--sur-accent); animation: pop var(--d-moyen) var(--courbe-ressort); }
  @keyframes pop { from { transform: scale(.6); } }

  .info { display: flex; gap: 10px; align-items: flex-start; margin-top: var(--e-4); padding: var(--e-3) 14px; background: var(--accent-doux); color: var(--accent-fort); border-radius: var(--r-champ); font-size: 14px; font-weight: var(--g-normal); }
  .prop { display: flex; justify-content: space-between; align-items: center; gap: var(--e-3); padding: var(--e-3) 0; border-top: 1px solid var(--bord-doux); }
  .prop p { margin: 0; font-size: 14px; }
  .prop s { color: var(--pale); }
  .ligne-btn { display: flex; gap: var(--e-2); }

  .tuiles { display: grid; grid-template-columns: 1fr 1fr; gap: var(--e-3); margin-top: var(--e-3); }
  .tuile { border-radius: var(--r-tuile); padding: 14px; min-height: 128px; display: flex; flex-direction: column; gap: var(--e-1); text-decoration: none; color: var(--encre); box-shadow: var(--ombre); background: var(--carte); transition: transform var(--d-rapide) var(--courbe-sortie); }
  a.tuile:active { transform: var(--appui); }
  .tuile-tete { display: flex; align-items: center; gap: 6px; font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); }
  .record { background: var(--record-doux); }
  .record .tuile-tete { color: var(--record); }
  .chiffre-tuile { font-size: 28px; font-weight: var(--g-noir); letter-spacing: -.035em; line-height: 1.1; margin-top: auto; }
  .chiffre-tuile small { font-size: 14px; letter-spacing: 0; color: var(--doux); }
  .tuile-pied { font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--doux); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .record .tuile-pied { color: var(--record); }
  .record.vide .tuile-pied { white-space: normal; margin-top: auto; }
  .mini-barres { display: flex; align-items: flex-end; gap: 5px; height: 30px; margin-top: 2px; }
  .mini-barres span { flex: 1; border-radius: 4px; background: var(--accent-clair); transform-origin: bottom; animation: monte 650ms var(--courbe-sortie) both; }
  .mini-barres span.der { background: var(--accent); }
  @keyframes monte { from { transform: scaleY(0); } }

  .titre-carte { display: flex; justify-content: space-between; align-items: baseline; gap: var(--e-2); }
  .corps-mini { max-width: 260px; margin: var(--e-2) auto 0; }

  .bloc-programme { margin-top: 28px; }
  .bloc-programme .titre-carte { margin-bottom: 10px; }
  .seances-prog { display: grid; grid-template-columns: 1fr 1fr; gap: var(--e-2); margin-top: var(--e-3); }
  .mini { background: var(--carte); border-radius: var(--r-champ); padding: var(--e-3) 14px; display: flex; flex-direction: column; font-weight: var(--g-fort); font-size: 14px; box-shadow: 0 0 0 1.5px transparent; transition: box-shadow var(--d-moyen) ease; }
  .mini.courante { box-shadow: 0 0 0 2px var(--accent); }
</style>
