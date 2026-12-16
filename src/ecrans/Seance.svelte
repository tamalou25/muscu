<script>
  import { etat, maj } from '../lib/etat.svelte.js';
  import { PAR_ID, suiteTest, terminerSeance, abandonnerSeance } from '../lib/actions.js';
  import { seancesDe, exoDans, modeReps } from '../lib/moteur/e1rm.js';
  import { parsePoids, parseReps } from '../lib/saisie.js';
  import { nombre, kg } from '../lib/format.js';
  import { serieRecord, objectifsDeSerie, valeurSerie } from '../lib/objectifs.js';
  import { recapCourant } from '../lib/recap.svelte.js';
  import { complet, prochaineEtape } from '../lib/repos.js';
  import { debloquerSon, vibrer, garderEcranAllume, libererEcran } from '../lib/son.js';
  import CarteExercice from '../composants/CarteExercice.svelte';
  import BandeauRepos, { repos, lancerRepos } from '../composants/BandeauRepos.svelte';
  import FeuilleRir from '../composants/FeuilleRir.svelte';
  import Feuille from '../composants/Feuille.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import Icone from '../composants/Icone.svelte';
  import Segments from '../composants/Segments.svelte';
  import { toast } from '../composants/Toast.svelte';

  const b = $derived(etat.d.brouillon);
  let sortie = false; // vrai quand on quitte volontairement (récap ou abandon)
  $effect(() => { if (!b && !sortie) location.hash = '#/'; });

  // Écran allumé pendant la séance
  $effect(() => {
    garderEcranAllume();
    const vis = () => { if (document.visibilityState === 'visible') garderEcranAllume(); };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); libererEcran(); };
  });

  // Chrono de la séance
  let maintenant = $state(Date.now());
  $effect(() => { const id = setInterval(() => (maintenant = Date.now()), 1000); return () => clearInterval(id); });
  const ecoule = $derived(b ? Math.max(0, Math.floor((maintenant - new Date(b.debut)) / 1000)) : 0);
  const chrono = $derived(`${Math.floor(ecoule / 60)}:${String(ecoule % 60).padStart(2, '0')}`);

  const estTest = (x) => x.prescription.mode === 'test';
  const sansPoids = (x) => x.prescription.mode === 'reps' || (estTest(x) && modeReps(PAR_ID.get(x.exId)));
  const tousFinis = $derived(b ? b.exercices.every(complet) : false);
  const prochain = $derived(prochaineEtape(b, PAR_ID));

  function suivant(d, depuis) {
    const ex = d.brouillon.exercices;
    for (let k = 1; k <= ex.length; k++) {
      const i = (depuis + k) % ex.length;
      if (!complet(ex[i])) return i;
    }
    return ex.length;
  }

  function derniere(exId) {
    const s = seancesDe(etat.d.seances, exId)[0];
    if (!s) return null;
    const ex = PAR_ID.get(exId);
    return exoDans(s, exId).series.map((r) => (modeReps(ex) ? `${r.reps} reps` : `${nombre(r.poids)} × ${r.reps}`)).join(' · ');
  }

  const ser = (d, i, j) => d.brouillon.exercices[i].series[j];

  // Séries validées en nombres (null = pas validée), comme elles seront enregistrées
  function validees(x) {
    const enReps = modeReps(PAR_ID.get(x.exId));
    return x.series.map((s) => {
      const reps = parseReps(s.reps);
      const poids = enReps ? 0 : parsePoids(s.poids);
      return s.fait && reps !== null && poids !== null ? { poids, reps } : null;
    });
  }
  const recordDe = (x) => serieRecord(etat.d.seances, PAR_ID.get(x.exId), validees(x));
  function texteRecord(x) {
    const j = recordDe(x);
    if (j < 0) return null;
    const ex = PAR_ID.get(x.exId);
    return modeReps(ex) ? 'Nouveau record de reps' : `Nouveau record : ${kg(valeurSerie(ex, validees(x)[j]))} estimés sur 1 rep`;
  }

  /** Récompense immédiate : record battu ou objectif atteint par la série j qui vient d'être validée. */
  function feter(i, j, recordAvant) {
    const x = etat.d.brouillon.exercices[i];
    const ex = PAR_ID.get(x.exId);
    const series = validees(x);
    const serie = series[j];
    if (!serie) return;
    const atteints = objectifsDeSerie(etat.d.objectifs, etat.d.seances, x.exId, series.filter((s, k) => s && k !== j), serie);
    const record = recordDe(x) === j && recordAvant !== j;
    if (!record && !atteints.length) return;
    vibrer([60, 50, 60, 50, 140]);
    if (record) toast(`Nouveau record : ${ex.nom}`);
    for (const o of atteints) toast(`Objectif atteint : ${modeReps(ex) ? `${o.reps} reps` : `${nombre(o.poids)} kg × ${o.reps}`}, ${ex.nom}`);
  }

  function saisirPoids(i, j, v) {
    maj((d) => { const s = ser(d, i, j); s.poids = v; if (s.fait && parsePoids(v) === null) s.fait = false; });
  }
  function saisirReps(i, j, v) {
    maj((d) => { const s = ser(d, i, j); s.reps = v; if (s.fait && parseReps(v) === null) s.fait = false; });
  }

  let rirPour = $state(null);

  function valider(i, j) {
    debloquerSon();
    const x = b.exercices[i];
    const s = x.series[j];
    if (s.fait) {
      // Annuler une série validée (en test : les lignes suivantes proposées disparaissent)
      maj((d) => {
        const y = d.brouillon.exercices[i];
        y.series[j].fait = false;
        if (estTest(y)) { y.series = y.series.slice(0, j + 1); y.testFini = false; }
        d.brouillon.actif = i;
      });
      return;
    }
    if (!sansPoids(x) && parsePoids(s.poids) === null) return toast('Indique le poids (ex. 12,5).');
    if (parseReps(s.reps) === null) return toast('Indique le nombre de reps.');
    vibrer(15);
    const recordAvant = recordDe(x);
    let rir = false;
    maj((d) => {
      const y = d.brouillon.exercices[i];
      y.series[j].fait = true;
      if (estTest(y)) {
        suiteTest(d, i);
        if (y.testFini) d.brouillon.actif = suivant(d, i);
      } else if (y.series.every((r) => r.fait)) {
        rir = y.rir === null;
        if (!rir) d.brouillon.actif = suivant(d, i);
      }
    });
    feter(i, j, recordAvant);
    if (rir) rirPour = i;
    if (!etat.d.brouillon.exercices.every(complet)) lancerRepos(etat.d.profil.repos ?? 90);
  }

  function choisirRir(v) {
    const i = rirPour;
    if (i === null) return; // feuille déjà fermée
    rirPour = null;
    maj((d) => { d.brouillon.exercices[i].rir = v; d.brouillon.actif = suivant(d, i); });
  }

  function ajouterSerie(i) {
    maj((d) => {
      const y = d.brouillon.exercices[i];
      const der = y.series[y.series.length - 1];
      y.series.push({ poids: der?.poids ?? '', reps: '', fait: false, aFond: false });
    });
  }

  let confirmerFin = $state(false);
  let quitter = $state(false);

  function terminer() {
    confirmerFin = false;
    sortie = true;
    const res = maj((d) => terminerSeance(d, new Date()));
    if (!res.ok) { sortie = false; return toast(res.erreur); }
    repos.actif = false;
    recapCourant.recap = res.recap;
    location.hash = '#/recap';
  }

  function abandonner() {
    quitter = false;
    sortie = true;
    repos.actif = false;
    maj(abandonnerSeance);
    location.hash = '#/';
  }
</script>

{#if b}
  <!-- Pendant le repos, assez de place en bas pour faire défiler la page au-dessus du bandeau -->
  <div class="ecran" data-ecran="seance" style:padding-bottom={repos.actif ? `calc(${Math.max(68, repos.hauteur) + 32}px + var(--bas))` : null}>
    <header>
      <button class="rond" aria-label="Quitter la séance" onclick={() => (quitter = true)}><Icone nom="croix" /></button>
      <div class="titre">
        <strong>{b.nom}</strong>
        <span>Cycle {b.programme.cycle}, semaine {b.programme.semaine}</span>
      </div>
      <span class="chrono" aria-label="Durée de la séance"><Icone nom="chrono" taille={16} /> {chrono}</span>
    </header>
    <p class="avance"><strong>{b.exercices.filter(complet).length}</strong> / {b.exercices.length} exercices</p>
    <Segments etats={b.exercices.map((x, i) => (complet(x) ? 'fait' : i === b.actif ? 'actif' : 'a-faire'))}
      label="{b.exercices.filter(complet).length} exercices sur {b.exercices.length}" />

    {#if b.reprise}
      <p class="reprise"><Icone nom="info" taille={16} /> Reprise après une pause : charges à −10 %.</p>
    {/if}

    {#each b.exercices as x, i (i)}
      <CarteExercice {x} ex={PAR_ID.get(x.exId)} numero={i + 1} active={i === b.actif} fini={complet(x)} sansPoids={sansPoids(x)} derniere={derniere(x.exId)} recordIndex={recordDe(x)} texteRecord={texteRecord(x)}
        onactiver={() => maj((d) => { d.brouillon.actif = i; })}
        onpoids={(j, v) => saisirPoids(i, j, v)} onreps={(j, v) => saisirReps(i, j, v)}
        onvalider={(j) => valider(i, j)} onajouter={() => ajouterSerie(i)} />
    {/each}

    {#if b.actif >= b.exercices.length}
      <article class="fin carte-active">
        <span class="fin-icone"><Icone nom="trophee" taille={30} /></span>
        <h2>Tout est fait, bien joué</h2>
        <p>Enregistre ta séance pour que le programme s'adapte.</p>
      </article>
    {/if}

    <div class="actions">
      <Bouton variante={tousFinis ? 'principal' : 'secondaire'} large onclick={() => (tousFinis ? terminer() : (confirmerFin = true))}>
        Terminer la séance
      </Bouton>
    </div>
  </div>

  <BandeauRepos {prochain} />
  <FeuilleRir ouverte={rirPour !== null} onchoix={choisirRir} />

  <Feuille ouverte={confirmerFin} titre="Terminer maintenant ?" onfermer={() => (confirmerFin = false)}>
    <p class="texte-feuille">Il reste des séries non faites. Seules les séries validées seront enregistrées.</p>
    <div class="pile">
      <Bouton variante="principal" large onclick={terminer}>Terminer et enregistrer</Bouton>
      <Bouton variante="fantome" large onclick={() => (confirmerFin = false)}>Continuer la séance</Bouton>
    </div>
  </Feuille>

  <Feuille ouverte={quitter} titre="Quitter la séance ?" onfermer={() => (quitter = false)}>
    <p class="texte-feuille">Tes séries sont sauvegardées : tu peux reprendre plus tard depuis l'accueil.</p>
    <div class="pile">
      <Bouton variante="sombre" large onclick={() => { quitter = false; location.hash = '#/'; }}>Reprendre plus tard</Bouton>
      <Bouton variante="danger" large onclick={abandonner}>Abandonner la séance</Bouton>
    </div>
  </Feuille>
{/if}

<style>
  header { display: flex; align-items: center; gap: var(--e-3); margin-bottom: var(--e-3); }
  .rond { width: 44px; height: 44px; border-radius: 50%; border: 0; background: var(--carte); color: var(--encre); box-shadow: var(--ombre); display: flex; align-items: center; justify-content: center; flex: none; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rond:active { transform: scale(.92); }
  .titre { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .titre strong { font-size: 19px; font-weight: var(--g-noir); letter-spacing: var(--serre); }
  .titre span { font-size: var(--t-petit); color: var(--doux); font-weight: var(--g-normal); }
  .chrono { display: inline-flex; align-items: center; gap: var(--e-1); font-weight: var(--g-noir); font-variant-numeric: tabular-nums; background: var(--carte); border-radius: var(--r-pilule); padding: var(--e-2) var(--e-3); box-shadow: var(--ombre); }
  .avance { margin: 0 0 6px; font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--doux); text-align: right; font-variant-numeric: tabular-nums; }
  .avance strong { color: var(--encre); }
  .reprise { display: flex; gap: var(--e-2); align-items: center; margin: 14px 0 0; padding: 10px var(--e-3); border-radius: var(--r-champ); background: var(--accent-doux); color: var(--accent-fort); font-size: var(--t-petit); font-weight: var(--g-normal); }
  .fin { margin-top: var(--e-3); background: var(--ok-doux); border-radius: var(--r-carte); padding: var(--e-6) 18px; text-align: center; color: var(--ok); animation: pop var(--d-lent) var(--courbe-ressort); }
  @keyframes pop { from { transform: scale(.92); opacity: 0; } }
  .fin-icone { width: 60px; height: 60px; border-radius: 50%; background: var(--carte); display: inline-flex; align-items: center; justify-content: center; box-shadow: var(--ombre); }
  .fin h2 { color: var(--encre); font-size: var(--t-titre-3); font-weight: var(--g-noir); margin-top: var(--e-3); }
  .fin p { color: var(--doux); margin: 6px 0 0; font-size: 14px; }
  .actions { margin-top: var(--e-5); }
  .texte-feuille { margin: -6px 0 18px; color: var(--doux); }
  .pile { display: flex; flex-direction: column; gap: var(--e-2); }
</style>
