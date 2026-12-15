<script>
  import { etat } from '../lib/etat.svelte.js';
  import { EXERCISES } from '../data/exercises.js';
  import { MUSCLES, MATERIEL, isFaisable } from '../lib/catalog.js';
  import Photo from '../composants/Photo.svelte';
  import Icone from '../composants/Icone.svelte';
  import EnTete from '../composants/EnTete.svelte';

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
</script>

<div class="ecran" data-ecran="exercices">
  {#if !muscle}
    <p class="sur">{EXERCISES.filter((e) => isFaisable(e, materiel)).length} faisables avec ton matériel</p>
    <h1>Exercices</h1>
    <div class="grille">
      {#each MUSCLES as m}
        <a class="muscle" href="#/exercices/{m.key}">
          <span class="nom">{m.label}</span>
          <span class="nb">{compte(m.key)} exercices</span>
        </a>
      {/each}
    </div>
  {:else}
    <EnTete titre={nomMuscle} retour="#/exercices" sur="{faisables.length} faisables" />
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
    <div class="liste">
      {#each faisables as e (e.id)}{@render ligne(e, false)}{/each}
    </div>
    {#if autres.length}
      <h2>Avec un autre matériel</h2>
      <div class="liste">
        {#each autres as e (e.id)}{@render ligne(e, true)}{/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .sur { margin: 0 0 4px; font-size: 13px; font-weight: 700; color: var(--doux); }
  h1 { font-size: 30px; font-weight: 800; margin-bottom: 18px; }
  h2 { font-size: 15px; font-weight: 800; color: var(--doux); margin: 24px 4px 10px; }
  .grille { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .muscle { background: var(--carte); border-radius: 20px; box-shadow: var(--ombre); padding: 18px 16px; min-height: 84px; display: flex; flex-direction: column; justify-content: space-between; text-decoration: none; color: var(--encre); transition: transform .12s; }
  .muscle:active { transform: scale(.97); }
  .nom { font-weight: 800; font-size: 17px; }
  .nb { font-size: 13px; color: var(--doux); font-weight: 600; }
  .liste { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); overflow: hidden; }
  .ex { display: flex; align-items: center; gap: 12px; padding: 10px 14px 10px 10px; text-decoration: none; color: var(--pale); min-height: 72px; }
  .ex + .ex { border-top: 1px solid #EEEEE9; }
  .ex.grise { opacity: .55; }
  .txt { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .txt strong { color: var(--encre); font-size: 15px; font-weight: 700; line-height: 1.25; }
  .txt span { font-size: 12.5px; color: var(--doux); font-weight: 600; }
  .badge { font-size: 11px; font-weight: 800; color: var(--accent); background: var(--accent-doux); border-radius: 999px; padding: 3px 8px; white-space: nowrap; }
</style>
