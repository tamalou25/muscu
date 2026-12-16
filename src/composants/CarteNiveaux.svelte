<script>
  import { etat, maj } from '../lib/etat.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { NIVEAUX, niveauxParMuscle, lirePoidsCorps } from '../lib/niveaux.js';
  import { nombre } from '../lib/format.js';
  import { noterPesee } from '../lib/poids.js';
  import Corps from './Corps.svelte';
  import Icone from './Icone.svelte';
  import { toast } from './Toast.svelte';

  /** Widget « Niveaux de force » : niveau de chaque muscle (Débutant → Élite), silhouette et prochain palier. */
  const d = $derived(etat.d);
  const poids = $derived(d.profil?.poidsCorps ?? null);
  const liste = $derived(niveauxParMuscle(d.seances, PAR_ID, poids));
  const classes = $derived(liste.filter((m) => m.niveau !== null).sort((a, b) => (b.niveau + b.avance) - (a.niveau + a.avance)));
  const sansNiveau = $derived(liste.filter((m) => m.niveau === null));
  const couleurs = $derived(Object.fromEntries(classes.map((m) => [m.muscle, `var(--niv-${m.niveau + 1})`])));
  const resume = $derived(classes.map((m) => `${m.label} ${NIVEAUX[m.niveau]}`).join(', '));
  const valeur = (m, v) => (m.enReps ? `${v} reps` : `${nombre(v)} kg`);

  let saisie = $state('');
  function enregistrer(e) {
    e.preventDefault();
    const p = lirePoidsCorps(saisie);
    if (p === null) return toast('Entre un poids entre 30 et 250 kg');
    if (!d.profil) return;
    maj((x) => noterPesee(x, p, new Date()));
    saisie = '';
    toast('Poids de corps enregistré');
  }
</script>

<section class="carte" data-niveaux>
  <div class="titre-carte">
    <h2>Niveaux de force</h2>
    {#if poids}<a class="petit-doux" href="#/reglages">pour {nombre(poids)} kg</a>{/if}
  </div>

  {#if !poids}
    <form class="poids" onsubmit={enregistrer}>
      <label for="poids-corps">Ton poids de corps, pour comparer tes charges</label>
      <div class="rang">
        <input id="poids-corps" inputmode="decimal" placeholder="ex. 60" bind:value={saisie} autocomplete="off" />
        <span class="unite">kg</span>
        <button type="submit">Valider</button>
      </div>
    </form>
  {/if}

  {#if classes.length}
    <div class="corps">
      <Corps {couleurs} label={`Niveaux : ${resume}`} />
    </div>
    <div class="legende" aria-hidden="true">
      {#each NIVEAUX as n, i}<span class="leg"><i style="background: var(--niv-{i + 1})"></i>{n}</span>{/each}
    </div>

    {#each classes as m (m.muscle)}
      <a class="ligne" href="#/exercice/{m.exId}" data-niveau={m.muscle}>
        <span class="tete">
          <strong>{m.label}</strong>
          <span class="badge"><i style="background: var(--niv-{m.niveau + 1})"></i>{NIVEAUX[m.niveau]}</span>
        </span>
        <span class="echelle" aria-hidden="true">
          {#each NIVEAUX as _, i}
            <span class="cran" class:plein={i < m.niveau} class:encours={i === m.niveau} style={i === m.niveau ? `--p: ${m.prochain ? Math.max(m.avance, 0.04) : 1}` : ''}><span></span></span>
          {/each}
        </span>
        <span class="pied">
          <span>{PAR_ID.get(m.exId).nom} : {valeur(m, m.valeur)}{m.enReps ? '' : ' estimés'}</span>
          {#if m.prochain}<span class="prochain">{NIVEAUX[m.prochain.niveau]} à {valeur(m, m.prochain.valeur)}</span>{:else}<span class="prochain">Niveau max</span>{/if}
        </span>
      </a>
    {/each}
  {:else}
    <p class="petit-vide">Fais un exercice de référence (développé couché, tractions, squat…) pour voir ton niveau.</p>
  {/if}

  {#if sansNiveau.length}
    <p class="note">Pas encore classés : {sansNiveau.map((m) => m.label).join(', ')}.</p>
  {/if}
  <p class="note">Repères indicatifs. En kg : max estimé ÷ poids de corps (haltères : un seul). Au poids du corps : reps d'affilée.</p>
</section>

<style>
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: var(--e-3); }
  .titre-carte { display: flex; justify-content: space-between; align-items: baseline; gap: var(--e-2); }
  h2 { font-size: var(--t-base); font-weight: var(--g-noir); margin-bottom: 10px; }
  .petit-doux { color: var(--doux); font-size: var(--t-legende); font-weight: var(--g-fort); text-decoration: none; }

  .poids { display: flex; flex-direction: column; gap: var(--e-2); padding: 14px; border-radius: var(--r-tuile); background: var(--accent-doux); margin-bottom: var(--e-3); }
  .poids label { font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--encre); }
  .rang { display: flex; align-items: center; gap: var(--e-2); }
  .rang input { width: 90px; min-height: 46px; border-radius: var(--r-champ); border: 1px solid var(--bord); background: var(--carte); padding: 0 12px; font-size: var(--t-base); font-weight: var(--g-noir); }
  .unite { color: var(--doux); font-weight: var(--g-fort); }
  .rang button { margin-left: auto; min-height: 46px; padding: 0 var(--e-5); border-radius: var(--r-bouton); border: 0; background: var(--accent); color: var(--sur-accent); font-weight: var(--g-noir); transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rang button:active { transform: var(--appui); }

  .corps { max-width: 300px; margin: var(--e-2) auto 0; }
  .legende { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 10px; margin: var(--e-3) 0 var(--e-2); font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--doux); }
  .leg { display: inline-flex; align-items: center; gap: var(--e-1); }
  .leg i { width: 12px; height: 12px; border-radius: 4px; }

  .ligne { display: flex; flex-direction: column; gap: var(--e-2); padding: 14px 0; border-top: 1px solid var(--bord-doux); text-decoration: none; color: inherit; transition: background-color var(--d-rapide) ease; }
  .ligne:active { background: var(--creux); }
  .tete { display: flex; justify-content: space-between; align-items: center; gap: var(--e-3); }
  .tete strong { font-size: var(--t-corps); font-weight: var(--g-fort); color: var(--encre); }
  .badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--creux); color: var(--encre); font-size: var(--t-legende); font-weight: var(--g-noir); }
  .badge i { width: 10px; height: 10px; border-radius: 3px; }
  .echelle { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
  .cran { height: 8px; border-radius: 4px; background: var(--creux); overflow: hidden; }
  .cran > span { display: block; height: 100%; width: 0; background: var(--niv-4); border-radius: 4px; }
  .cran.plein > span { width: 100%; }
  .cran.encours > span { width: calc(var(--p) * 100%); animation: remplit 900ms var(--courbe-sortie) both; }
  @keyframes remplit { from { width: 0; } }
  .pied { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px var(--e-3); font-size: 12.5px; color: var(--doux); }
  .prochain { color: var(--encre); font-weight: var(--g-fort); }
  .petit-vide { margin: 6px 0 0; color: var(--doux); font-size: 14px; }
  .note { margin: var(--e-2) 0 0; font-size: 12.5px; color: var(--pale); }
</style>
