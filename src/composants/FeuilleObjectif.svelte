<script>
  import { untrack } from 'svelte';
  import { etat, maj } from '../lib/etat.svelte.js';
  import { PAR_ID } from '../lib/actions.js';
  import { modeReps } from '../lib/moteur/e1rm.js';
  import { parsePoids, parseReps } from '../lib/saisie.js';
  import { nombre } from '../lib/format.js';
  import { erreurObjectif, meilleureSerie, ajouterObjectif, modifierObjectif, supprimerObjectif, restaurerObjectif } from '../lib/objectifs.js';
  import Feuille from './Feuille.svelte';
  import Bouton from './Bouton.svelte';
  import Icone from './Icone.svelte';
  import { toast } from './Toast.svelte';

  /** Créer (objectif = null, exId facultatif) ou modifier un objectif poids × reps. */
  let { ouverte = false, objectif = null, exId: exIdDepart = null, onfermer } = $props();

  let exId = $state(null);
  let poids = $state('');
  let reps = $state('');
  let tente = $state(false);

  const d = $derived(etat.d);
  const programme = $derived([...new Set((d.programme?.seances ?? []).flatMap((s) => s.exercices))].filter((id) => PAR_ID.has(id)));
  const faits = $derived([...new Set(d.seances.flatMap((s) => s.exercices.map((x) => x.exId)))].filter((id) => PAR_ID.has(id) && !programme.includes(id)));
  const autre = $derived(exId && !programme.includes(exId) && !faits.includes(exId) ? exId : null);

  const ex = $derived(exId ? PAR_ID.get(exId) : null);
  const enReps = $derived(ex ? modeReps(ex) : false);
  const meilleure = $derived(ex ? meilleureSerie(d.seances, ex) : null);
  const saisi = $derived({ poids: enReps ? 0 : parsePoids(poids), reps: parseReps(reps) });
  const erreur = $derived(ex ? erreurObjectif(d.seances, ex, saisi) : 'Choisis un exercice.');
  const montrer = $derived(tente || (reps !== '' && (enReps || poids !== '')));
  const serieTxt = (s) => (enReps ? `${s.reps} reps` : `${nombre(s.poids)} kg × ${s.reps}`);

  /** Propose une cible un cran au-dessus de la meilleure série. */
  function suggerer() {
    const e = PAR_ID.get(exId);
    const m = e ? meilleureSerie(d.seances, e) : null;
    if (!m) { poids = ''; reps = ''; return; }
    if (modeReps(e)) { poids = ''; reps = String(m.reps + 2); } else { poids = nombre(m.poids + 2.5); reps = String(m.reps); }
  }

  function ouvrir() {
    tente = false;
    if (objectif) {
      exId = objectif.exId;
      poids = objectif.poids ? nombre(objectif.poids) : '';
      reps = String(objectif.reps);
    } else {
      exId = exIdDepart ?? programme[0] ?? faits[0] ?? null;
      suggerer();
    }
  }
  $effect(() => { if (ouverte) untrack(ouvrir); });

  function enregistrer() {
    tente = true;
    if (erreur) return;
    maj((x) => (objectif ? modifierObjectif(x, objectif.id, saisi) : ajouterObjectif(x, ex, saisi, new Date())));
    toast(objectif ? 'Objectif modifié' : 'Objectif enregistré');
    onfermer?.();
  }

  function supprimer() {
    const retire = maj((x) => supprimerObjectif(x, objectif.id));
    onfermer?.();
    toast('Objectif supprimé', { label: 'Annuler', fn: () => maj((x) => restaurerObjectif(x, retire)) });
  }
</script>

<Feuille {ouverte} titre={objectif ? 'Modifier l’objectif' : 'Nouvel objectif'} {onfermer}>
  <div class="formulaire" data-feuille-objectif>
    {#if objectif}
      <p class="exo">{ex?.nom}</p>
    {:else}
      <label class="bloc">
        <span class="etiquette">Exercice</span>
        <span class="select">
          <select bind:value={exId} onchange={suggerer} aria-label="Exercice">
            {#if autre}<option value={autre}>{PAR_ID.get(autre).nom}</option>{/if}
            {#if programme.length}
              <optgroup label="Ton programme">
                {#each programme as id}<option value={id}>{PAR_ID.get(id).nom}</option>{/each}
              </optgroup>
            {/if}
            {#if faits.length}
              <optgroup label="Déjà faits">
                {#each faits as id}<option value={id}>{PAR_ID.get(id).nom}</option>{/each}
              </optgroup>
            {/if}
          </select>
          <Icone nom="suivant" taille={18} />
        </span>
      </label>
    {/if}

    <div class="ligne">
      {#if !enReps}
        <label class="champ">
          <span class="etiquette">Poids</span>
          <span class="saisie"><input class="o-poids" type="text" inputmode="decimal" autocomplete="off" bind:value={poids} /><span class="unite">kg</span></span>
        </label>
        <span class="fois" aria-hidden="true">×</span>
      {/if}
      <label class="champ">
        <span class="etiquette">Répétitions</span>
        <span class="saisie"><input class="o-reps" type="text" inputmode="numeric" autocomplete="off" bind:value={reps} /><span class="unite">reps</span></span>
      </label>
    </div>

    <p class="aide">
      {#if meilleure}Ta meilleure série : <strong>{serieTxt(meilleure)}</strong>.{/if}
      Atteint quand une série fait au moins {enReps ? 'ces reps' : 'ce poids et ces reps'}.
    </p>
    {#if montrer && erreur}<p class="erreur" role="alert">{erreur}</p>{/if}

    <div class="pile">
      <Bouton variante="principal" large onclick={enregistrer}>Enregistrer l’objectif</Bouton>
      {#if objectif}<Bouton variante="danger" large onclick={supprimer}>Supprimer l’objectif</Bouton>{/if}
    </div>
  </div>
</Feuille>

<style>
  .formulaire { display: flex; flex-direction: column; gap: 14px; }
  .exo { margin: -6px 0 0; font-weight: var(--g-fort); color: var(--doux); }
  .bloc, .champ { display: flex; flex-direction: column; gap: 6px; }
  .champ { flex: 1; min-width: 0; }
  .etiquette { font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); }
  .select, .saisie { position: relative; display: block; }
  select, input { width: 100%; height: 54px; border-radius: var(--r-champ); border: 1.5px solid var(--bord); background: var(--carte); font-weight: var(--g-noir); outline: none; transition: border-color var(--d-rapide) ease; }
  select { appearance: none; padding: 0 44px 0 14px; font-size: var(--t-corps); text-overflow: ellipsis; }
  input { padding: 0 48px 0 14px; font-size: 19px; font-variant-numeric: tabular-nums; }
  select:focus, input:focus { border-color: var(--accent); box-shadow: var(--anneau); }
  .select :global(svg) { position: absolute; right: 14px; top: 50%; transform: translateY(-50%) rotate(90deg); color: var(--doux); pointer-events: none; }
  .unite { position: absolute; right: var(--e-3); top: 50%; transform: translateY(-50%); font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--pale); pointer-events: none; }
  .ligne { display: flex; align-items: flex-end; gap: var(--e-2); }
  .fois { color: var(--pale); font-weight: var(--g-fort); padding-bottom: 16px; }
  .aide { margin: 0; font-size: var(--t-petit); color: var(--doux); line-height: 1.45; }
  .aide strong { color: var(--encre); }
  .erreur { margin: -4px 0 0; font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--danger); }
  .pile { display: flex; flex-direction: column; gap: var(--e-2); margin-top: var(--e-1); }
</style>
