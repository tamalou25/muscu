<script>
  import { etat } from '../lib/etat.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { MUSCLES } from '../lib/catalog.js';
  import { volumeParSemaine, listeRecords, volumeSeance, pointsCourbe, seriesParMuscle, niveauSeries, calendrierAnnee, serieSemaines } from '../lib/stats.js';
  import { nombre, dateCourte, nomSeance, volumeTexte } from '../lib/format.js';
  import { widgets } from '../lib/ui.svelte.js';
  import Icone from '../composants/Icone.svelte';
  import Nombre from '../composants/Nombre.svelte';
  import Barres from '../composants/Barres.svelte';
  import Courbe from '../composants/Courbe.svelte';
  import Corps from '../composants/Corps.svelte';
  import Annee from '../composants/Annee.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import FeuillePersonnaliser from '../composants/FeuillePersonnaliser.svelte';
  import CarteObjectifs from '../composants/CarteObjectifs.svelte';
  import FeuilleObjectif from '../composants/FeuilleObjectif.svelte';
  import CarteNiveaux from '../composants/CarteNiveaux.svelte';
  import CartePoids from '../composants/CartePoids.svelte';

  const d = $derived(etat.d);
  const semaines = $derived(volumeParSemaine(d.seances, new Date(), 8));
  const records = $derived(listeRecords(d.seances, PAR_ID).slice(0, 8));
  const historique = $derived([...d.seances].sort((a, b) => b.date.localeCompare(a.date)));
  let tout = $state(false);
  const cetteSemaine = $derived(semaines.at(-1));

  // Courbe de force : l'exercice le plus suivi (au moins 2 séances)
  const PERIODES = [['8 semaines', 56], ['3 mois', 91], ['Tout', Infinity]];
  let periode = $state(0);
  const principal = $derived.by(() => {
    let mieux = null;
    for (const r of listeRecords(d.seances, PAR_ID)) {
      const pts = pointsCourbe(d.seances, PAR_ID.get(r.exId));
      if (pts.length >= 2 && (!mieux || pts.length > mieux.points.length)) mieux = { exId: r.exId, enReps: r.enReps, points: pts };
    }
    return mieux;
  });
  const pointsPeriode = $derived.by(() => {
    if (!principal) return [];
    const jours = PERIODES[periode][1];
    const limite = Date.now() - jours * 86400000;
    const pts = principal.points.filter((p) => new Date(p.date).getTime() >= limite);
    return pts.length >= 2 ? pts : principal.points.slice(-2);
  });
  const evolution = $derived(pointsPeriode.length >= 2 && pointsPeriode[0].valeur > 0 ? Math.round((pointsPeriode.at(-1).valeur / pointsPeriode[0].valeur - 1) * 100) : 0);

  // Silhouette : séries par semaine sur 4 semaines
  const NIV = ['var(--corps-muscle)', 'var(--niv-1)', 'var(--niv-2)', 'var(--niv-3)', 'var(--niv-4)', 'var(--niv-5)'];
  const parSemaine = $derived(Object.fromEntries(Object.entries(seriesParMuscle(d.seances, PAR_ID, new Date(Date.now() - 28 * 86400000))).map(([m, n]) => [m, n / 4])));
  const couleursCorps = $derived(Object.fromEntries(Object.entries(parSemaine).map(([m, n]) => [m, NIV[niveauSeries(n)]])));
  const resumeCorps = $derived(MUSCLES.filter((m) => parSemaine[m.key] > 0).map((m) => `${m.label} ${nombre(parSemaine[m.key])}`).join(', '));
  const LEGENDE = [[1, '1–3'], [2, '4–6'], [3, '7–9'], [4, '10–14'], [5, '15+']];

  // Année à la salle et série de semaines
  const calendrier = $derived(calendrierAnnee(d.seances, new Date()));
  const serie = $derived(serieSemaines(d.seances, new Date()));
  const nomDe = (id) => { const s = d.seances.find((x) => x.id === id); return s ? nomSeance(d, s.type) : 'Séance'; };

  let personnaliser = $state(false);
  let objectif = $state({ ouverte: false, choisi: null });
  const blocs = $derived(widgets('progres').filter((w) => w.visible));
</script>

<div class="ecran" data-ecran="progres">
  <header>
    <h1 class="titre-ecran">Progrès</h1>
    {#if d.seances.length}
      <button class="rond" aria-label="Personnaliser l'écran" onclick={() => (personnaliser = true)}><Icone nom="grille" /></button>
    {/if}
  </header>

  {#if d.seances.length === 0}
    <section class="vide carte">
      <div class="vide-corps"><Corps label="Silhouette, aucun muscle travaillé pour l'instant" /></div>
      <h2>Ta progression commence ici</h2>
      <p>Après ta première séance, tu verras ta courbe de force, tes records et les muscles que tu as travaillés.</p>
      <a class="lien-bouton" href="#/">Voir la séance du jour <Icone nom="fleche" taille={18} /></a>
    </section>
  {:else}
    {#if blocs.length === 0}
      <section class="vide carte">
        <p>Tous les blocs sont masqués.</p>
        <Bouton variante="secondaire" onclick={() => (personnaliser = true)}>Choisir quoi afficher</Bouton>
      </section>
    {/if}
    {#each blocs as w (w.id)}
      {#if w.id === 'resume'}
        <div class="stats">
          <div class="stat"><span class="val"><Nombre valeur={d.seances.length} /></span><span class="lib">séances</span></div>
          <div class="stat"><span class="val"><Nombre valeur={cetteSemaine.seances} /></span><span class="lib">cette semaine</span></div>
          <div class="stat"><span class="val"><Nombre valeur={cetteSemaine.volume} format={volumeTexte} /></span><span class="lib">volume semaine</span></div>
        </div>
      {:else if w.id === 'courbe'}
        <section class="force heros">
          {#if principal}
            <div class="force-tete">
              <div>
                <p class="surtitre">{PAR_ID.get(principal.exId).nom}</p>
                <p class="hero" class:hausse={evolution > 0}><Nombre valeur={evolution} format={(n) => `${n > 0 ? '+' : ''}${Math.round(n)} %`} /></p>
                <p class="sous">{principal.enReps ? 'Reps max' : 'Force (max estimé)'} sur {pointsPeriode.length} séances</p>
              </div>
              <a class="voir" href="#/exercice/{principal.exId}" aria-label="Fiche : {PAR_ID.get(principal.exId).nom}"><Icone nom="suivant" /></a>
            </div>
            {#key periode}<Courbe points={pointsPeriode} unite={principal.enReps ? 'reps' : 'kg'} />{/key}
            <div class="choix-periode" role="group" aria-label="Période">
              {#each PERIODES as [lib], i}
                <button aria-pressed={periode === i} onclick={() => (periode = i)}>{lib}</button>
              {/each}
            </div>
          {:else}
            <p class="surtitre">Force</p>
            <p class="petit-vide">La courbe apparaît quand un exercice a été fait 2 fois.</p>
          {/if}
        </section>
      {:else if w.id === 'poids'}
        <CartePoids />
      {:else if w.id === 'objectifs'}
        <CarteObjectifs onnouveau={() => (objectif = { ouverte: true, choisi: null })} onmodifier={(o) => (objectif = { ouverte: true, choisi: o })} />
      {:else if w.id === 'niveaux'}
        <CarteNiveaux />
      {:else if w.id === 'annee'}
        <section class="carte" data-annee>
          <div class="titre-carte">
            <h2>Ton année à la salle</h2>
            <span class="petit-doux">{calendrier.totalSeances} séance{calendrier.totalSeances > 1 ? 's' : ''} en 12 mois</span>
          </div>
          <Annee {calendrier} {serie} {nomDe} />
        </section>
      {:else if w.id === 'corps'}
        <section class="carte">
          <div class="titre-carte">
            <h2>Muscles travaillés</h2>
            <span class="petit-doux">4 semaines</span>
          </div>
          <div class="corps">
            <Corps couleurs={couleursCorps} label={resumeCorps ? `Séries par semaine : ${resumeCorps}` : 'Aucun muscle travaillé ces 4 dernières semaines'} />
          </div>
          <div class="legende" aria-hidden="true">
            <span class="leg-titre">séries / sem.</span>
            {#each LEGENDE as [n, t]}<span class="leg"><i style="background: var(--niv-{n})"></i>{t}</span>{/each}
          </div>
        </section>
      {:else if w.id === 'volume'}
        <section class="carte">
          <div class="titre-carte">
            <h2>Volume par semaine</h2>
            <span class="petit-doux">{volumeTexte(cetteSemaine.volume)} cette semaine</span>
          </div>
          <Barres {semaines} />
        </section>
      {:else if w.id === 'records' && records.length}
        <section class="carte">
          <h2>Records</h2>
          {#each records as r (r.exId)}
            <a class="ligne" href="#/exercice/{r.exId}" data-record={r.exId}>
              <span class="medaille" aria-hidden="true"><Icone nom="trophee" taille={16} /></span>
              <span class="txt"><strong>{PAR_ID.get(r.exId).nom}</strong><span>{dateCourte(r.date)}</span></span>
              <span class="valeur">{nombre(r.valeur)} {r.enReps ? 'reps' : 'kg'}</span>
              <Icone nom="suivant" />
            </a>
          {/each}
          <p class="note">En kg : max estimé sur 1 répétition.</p>
        </section>
      {:else if w.id === 'historique'}
        <section class="carte">
          <h2>Historique</h2>
          {#each tout ? historique : historique.slice(0, 10) as s (s.id)}
            <a class="ligne" href="#/progres/{s.id}" data-historique={s.id}>
              <span class="date-pastille" aria-hidden="true"><strong>{new Date(s.date).getDate()}</strong>{new Date(s.date).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</span>
              <span class="txt"><strong>{nomSeance(d, s.type)}</strong><span>{dateCourte(s.date)}, {s.exercices.length} exercices</span></span>
              <span class="valeur doux">{volumeTexte(volumeSeance(s))}</span>
              <Icone nom="suivant" />
            </a>
          {/each}
          {#if !tout && historique.length > 10}
            <button class="plus" onclick={() => (tout = true)}>Voir les {historique.length} séances</button>
          {/if}
        </section>
      {/if}
    {/each}
  {/if}
</div>

<FeuilleObjectif ouverte={objectif.ouverte} objectif={objectif.choisi} onfermer={() => (objectif = { ...objectif, ouverte: false })} />
<FeuillePersonnaliser onglet="progres" titre="Personnaliser l'écran" ouverte={personnaliser} onfermer={() => (personnaliser = false)} />

<style>
  header { display: flex; justify-content: space-between; align-items: center; gap: var(--e-3); margin-bottom: var(--e-4); min-height: 44px; }
  .rond { width: 44px; height: 44px; flex: none; border-radius: 50%; border: 0; background: var(--carte); box-shadow: var(--ombre); color: var(--encre); display: flex; align-items: center; justify-content: center; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rond:active { transform: scale(.92); }
  h2 { font-size: var(--t-base); font-weight: var(--g-noir); margin-bottom: 10px; }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: var(--e-3); }
  .titre-carte { display: flex; justify-content: space-between; align-items: baseline; gap: var(--e-2); }
  .petit-doux { color: var(--doux); font-size: var(--t-legende); font-weight: var(--g-fort); }

  .vide { text-align: center; padding: var(--e-6) var(--e-5); display: flex; flex-direction: column; align-items: center; gap: var(--e-2); }
  .vide-corps { width: 190px; opacity: .9; margin-bottom: var(--e-2); }
  .vide h2 { font-size: var(--t-titre-3); margin: 0; }
  .vide p { color: var(--doux); margin: 0 0 var(--e-2); font-size: var(--t-corps); line-height: 1.45; }
  .lien-bouton { display: inline-flex; align-items: center; gap: var(--e-2); min-height: 48px; padding: 0 var(--e-5); border-radius: var(--r-bouton); background: var(--inverse); color: var(--sur-inverse); font-weight: var(--g-noir); text-decoration: none; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .lien-bouton:active { transform: var(--appui); }

  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--e-2); margin-top: var(--e-3); }
  .stat { background: var(--carte); border-radius: var(--r-tuile); box-shadow: var(--ombre); padding: 14px 6px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .val { font-size: var(--t-titre-2); font-weight: var(--g-noir); letter-spacing: -.03em; }
  .lib { font-size: var(--t-legende); color: var(--doux); font-weight: var(--g-normal); text-align: center; }

  .force { border-radius: var(--r-carte); padding: 18px; margin-top: var(--e-3); }
  .force .hero.hausse { color: var(--sur-heros); }
  .force .choix-periode button[aria-pressed='true'] { background: var(--sur-heros); color: var(--heros-2); box-shadow: 0 2px 6px rgba(10, 16, 50, .25); }
  .force-tete { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--e-3); margin-bottom: var(--e-2); }
  .force-tete .surtitre { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 260px; }
  .hero { margin: 2px 0 0; font-size: var(--t-chiffre); font-weight: var(--g-noir); letter-spacing: var(--tres-serre); line-height: 1; }
  .hero.hausse { color: var(--ok); }
  .sous { margin: 6px 0 0; font-size: var(--t-petit); color: var(--doux); font-weight: var(--g-normal); }
  .voir { width: 40px; height: 40px; flex: none; border-radius: 50%; background: var(--creux); color: var(--encre); display: flex; align-items: center; justify-content: center; }
  .choix-periode { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; margin-top: 14px; background: var(--creux); border-radius: var(--r-champ); padding: 3px; }
  .choix-periode button { min-height: 36px; border: 0; border-radius: 11px; background: transparent; font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); transition: background-color var(--d-moyen) ease, color var(--d-moyen) ease; }
  .choix-periode button[aria-pressed='true'] { background: var(--carte); color: var(--encre); font-weight: var(--g-noir); box-shadow: 0 1px 2px rgba(0, 0, 0, .08); }
  .petit-vide { margin: 6px 0 0; color: var(--doux); font-size: 14px; }

  .corps { max-width: 300px; margin: var(--e-2) auto 0; }
  .legende { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 10px; margin-top: var(--e-3); font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--doux); font-variant-numeric: tabular-nums; }
  .leg-titre { width: 100%; text-align: center; color: var(--pale); }
  .leg { display: inline-flex; align-items: center; gap: var(--e-1); }
  .leg i { width: 12px; height: 12px; border-radius: 4px; }

  .ligne { display: flex; align-items: center; gap: 10px; min-height: 62px; border-top: 1px solid var(--bord-doux); text-decoration: none; color: var(--pale); transition: background-color var(--d-rapide) ease; }
  .ligne:active { background: var(--creux); }
  .medaille { width: 32px; height: 32px; flex: none; border-radius: 50%; background: var(--record-doux); color: var(--record); display: flex; align-items: center; justify-content: center; }
  .date-pastille { width: 40px; height: 42px; flex: none; border-radius: 12px; background: var(--creux); display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 10.5px; font-weight: var(--g-fort); color: var(--doux); line-height: 1.1; }
  .date-pastille strong { font-size: var(--t-base); color: var(--encre); font-weight: var(--g-noir); }
  .txt { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .txt strong { color: var(--encre); font-size: var(--t-corps); font-weight: var(--g-fort); }
  .txt span { font-size: 12.5px; color: var(--doux); font-weight: var(--g-normal); }
  .valeur { color: var(--accent); font-weight: var(--g-noir); font-size: var(--t-corps); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .valeur.doux { color: var(--doux); font-size: 14px; }
  .note { margin: var(--e-2) 0 0; font-size: 12.5px; color: var(--pale); }
  .plus { width: 100%; min-height: 44px; background: none; border: 0; border-radius: var(--r-champ); color: var(--accent); font-weight: var(--g-fort); }
  .plus:active { background: var(--accent-doux); }
</style>
