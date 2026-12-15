<script>
  import { etat } from '../lib/etat.svelte.js';
  import { EXERCISES } from '../data/exercises.js';
  import { MUSCLES, MATERIEL, isFaisable } from '../lib/catalog.js';
  import { widgets } from '../lib/ui.svelte.js';
  import Photo from '../composants/Photo.svelte';
  import Icone from '../composants/Icone.svelte';
  import EnTete from '../composants/EnTete.svelte';
  import Corps from '../composants/Corps.svelte';
  import FeuillePersonnaliser from '../composants/FeuillePersonnaliser.svelte';

  let { muscle = null } = $props();
  const materiel = $derived(etat.d.profil?.materiel ?? []);
  const auProgramme = $derived(new Set(etat.d.programme?.seances.flatMap((s) => s.exercices) ?? []));
  const MAT = new Map(MATERIEL.map((m) => [m.key, m.label]));
  const nomMuscle = $derived(MUSCLES.find((m) => m.key === muscle)?.label ?? 'Exercices');

  const tri = (a, b) => a.nom.localeCompare(b.nom, 'fr');
  const duMuscle = $derived(EXERCISES.filter((e) => e.muscle === muscle).sort(tri));
  const faisables = $derived(duMuscle.filter((e) => isFaisable(e, materiel)));
  const autres = $derived(duMuscle.filter((e) => !isFaisable(e, materiel)));
  const compte = (m) => EXERCISES.filter((e) => e.muscle === m && isFaisable(e, materiel)).length;
  const texteMateriel = (e) => e.materiel.filter((m) => m !== 'corps').map((m) => MAT.get(m)).join(' + ') || 'Poids du corps';

  let personnaliser = $state(false);
  const blocs = $derived(widgets('exercices').filter((w) => w.visible));
  const avecCorps = $derived(blocs.some((w) => w.id === 'corps'));
</script>

<div class="ecran" data-ecran="exercices">
  {#if !muscle}
    <header>
      <div>
        <p class="surtitre">{EXERCISES.filter((e) => isFaisable(e, materiel)).length} faisables avec ton matériel</p>
        <h1 class="titre-ecran">Exercices</h1>
      </div>
      <button class="rond" aria-label="Personnaliser l'écran" onclick={() => (personnaliser = true)}><Icone nom="grille" /></button>
    </header>
    {#each blocs as w (w.id)}
      {#if w.id === 'corps'}
        <section class="carte corps-carte">
          <p class="consigne-corps">Touche le muscle à travailler</p>
          <Corps lien />
        </section>
      {:else if w.id === 'muscles'}
        <div class="grille">
          {#each MUSCLES as m, i}
            <a class="muscle" href="#/exercices/{m.key}" style="animation-delay: {i * 25}ms">
              <span class="nom">{m.label}</span>
              <span class="nb">{compte(m.key)} exercices</span>
            </a>
          {/each}
        </div>
      {/if}
    {/each}
  {:else}
    <EnTete titre={nomMuscle} retour="#/exercices" sur="{faisables.length} faisables" />
    {#if avecCorps}
      <div class="corps-choisi">
        <Corps couleurs={{ [muscle]: 'var(--accent)' }} selection={muscle} label="{nomMuscle} sur la silhouette" />
      </div>
    {/if}
    {#snippet ligne(e, grise)}
      <a class="ex" class:grise href="#/exercice/{e.id}" data-exercice={e.id}>
        <Photo image={e.image} alt="" />
        <span class="txt">
          <strong>{e.nom}</strong>
          <span>{texteMateriel(e)}</span>
        </span>
        {#if auProgramme.has(e.id)}<span class="badge">Au programme</span>{/if}
        <Icone nom="suivant" />
      </a>
    {/snippet}
    {#if faisables.length}
      <div class="liste">
        {#each faisables as e (e.id)}{@render ligne(e, false)}{/each}
      </div>
    {:else}
      <p class="vide">Aucun exercice faisable avec ton matériel actuel. Tu peux en ajouter dans Réglages, « Modifier mon programme ».</p>
    {/if}
    {#if autres.length}
      <h2>Avec un autre matériel</h2>
      <div class="liste">
        {#each autres as e (e.id)}{@render ligne(e, true)}{/each}
      </div>
    {/if}
  {/if}
</div>

<FeuillePersonnaliser onglet="exercices" titre="Personnaliser l'écran" ouverte={personnaliser} onfermer={() => (personnaliser = false)} />

<style>
  header { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--e-3); margin-bottom: var(--e-4); }
  .rond { width: 44px; height: 44px; flex: none; border-radius: 50%; border: 0; background: var(--carte); box-shadow: var(--ombre); color: var(--encre); display: flex; align-items: center; justify-content: center; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rond:active { transform: scale(.92); }
  h2 { font-size: var(--t-corps); font-weight: var(--g-noir); color: var(--doux); margin: var(--e-6) var(--e-1) 10px; }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); }
  .corps-carte { padding: 14px var(--e-4) var(--e-3); margin-bottom: var(--e-3); }
  .consigne-corps { margin: 0 0 10px; text-align: center; font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); }
  .grille { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: var(--e-3); }
  .muscle { background: var(--carte); border-radius: var(--r-tuile); box-shadow: var(--ombre); padding: 18px var(--e-4); min-height: 84px; display: flex; flex-direction: column; justify-content: space-between; text-decoration: none; color: var(--encre); transition: transform var(--d-rapide) var(--courbe-sortie); animation: apparait var(--d-moyen) var(--courbe-sortie) both; }
  .muscle:active { transform: var(--appui); }
  @keyframes apparait { from { opacity: 0; transform: translateY(6px); } }
  .nom { font-weight: var(--g-noir); font-size: var(--t-sous-titre); }
  .nb { font-size: var(--t-petit); color: var(--doux); font-weight: var(--g-normal); }
  .corps-choisi { width: 190px; margin: calc(-1 * var(--e-2)) auto var(--e-3); }
  .liste { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); overflow: hidden; }
  .ex { display: flex; align-items: center; gap: var(--e-3); padding: 10px 14px 10px 10px; text-decoration: none; color: var(--pale); min-height: 72px; transition: background-color var(--d-rapide) ease; }
  .ex:active { background: var(--creux); }
  .ex + .ex { border-top: 1px solid var(--bord-doux); }
  .ex.grise { opacity: .55; }
  .txt { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .txt strong { color: var(--encre); font-size: var(--t-corps); font-weight: var(--g-fort); line-height: 1.25; }
  .txt span { font-size: 12.5px; color: var(--doux); font-weight: var(--g-normal); }
  .badge { font-size: 11px; font-weight: var(--g-noir); color: var(--accent-fort); background: var(--accent-doux); border-radius: var(--r-pilule); padding: 3px var(--e-2); white-space: nowrap; }
  .vide { background: var(--carte); border-radius: var(--r-carte); padding: var(--e-5); color: var(--doux); font-size: 14px; line-height: 1.45; margin: 0; }
</style>
