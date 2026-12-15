<script>
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { duree as dureeAnim } from '../lib/mouvement.js';
  import { MATERIEL } from '../data/referentiel.js';
  import { EXERCISES } from '../data/exercises.js';
  import { variante } from '../lib/moteur/cycle.js';
  import { apercu, adopter, PAR_ID } from '../lib/actions.js';
  import { maj } from '../lib/etat.svelte.js';
  import Bouton from '../composants/Bouton.svelte';
  import Icone from '../composants/Icone.svelte';
  import Segments from '../composants/Segments.svelte';

  /** initial : profil existant (modification depuis Réglages) ; onfini : appelé après « Commencer ». */
  let { initial = null, onfini = () => {}, onannuler = null } = $props();

  const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const DUREES = [
    { v: 30, aide: '3 exercices' }, { v: 45, aide: '4 exercices' },
    { v: 60, aide: '5 exercices' }, { v: 75, aide: '6 exercices' },
  ];
  const DECOUPAGE_TEXTE = {
    2: 'Corps complet A / B', 3: 'Poussée · Tirage · Jambes', 4: 'Haut · Bas · Haut · Bas',
    5: 'Poussée · Tirage · Jambes · Haut · Bas', 6: 'Poussée · Tirage · Jambes × 2',
  };

  let etape = $state(0);
  let sens = $state(1);
  let materiel = $state(new Set(initial?.materiel ?? []));
  let nbJours = $state(initial?.jours?.length ?? 3);
  let jours = $state(new Set(initial?.jours ?? []));
  let duree = $state(initial?.duree ?? 45);
  let programme = $state(null);

  const profil = () => ({ materiel: [...materiel], jours: [...jours], duree, repos: initial?.repos ?? 90 });
  const valide = $derived(
    etape === 0 ? true :
    etape === 1 ? jours.size === nbJours :
    etape === 2 ? Boolean(duree) : true
  );

  function basculer(set, v) {
    const s = new Set(set);
    s.has(v) ? s.delete(v) : s.add(v);
    return s;
  }

  function aller(n) {
    sens = n > etape ? 1 : -1;
    if (n === 3) programme = apercu(profil());
    etape = n;
  }

  let vus = new Set();
  function changer(cle, id) {
    vus.add(id);
    const exclus = new Set([...programme.seances.flatMap((s) => s.exercices), ...vus]);
    let v = variante(PAR_ID.get(id), EXERCISES, new Set(materiel), exclus);
    if (!v) { vus = new Set([id]); v = variante(PAR_ID.get(id), EXERCISES, new Set(materiel), new Set([...programme.seances.flatMap((s) => s.exercices)])); }
    if (!v) return;
    const s = programme.seances.find((x) => x.cle === cle);
    s.exercices[s.exercices.indexOf(id)] = v.id;
  }

  function commencer() {
    maj((d) => adopter(d, profil(), $state.snapshot(programme)));
    onfini();
  }
</script>

<div class="questionnaire" data-ecran="questionnaire">
  <header>
    {#if etape > 0}
      <button class="rond" aria-label="Étape précédente" onclick={() => aller(etape - 1)}><Icone nom="retour" /></button>
    {:else if onannuler}
      <button class="rond" aria-label="Annuler" onclick={onannuler}><Icone nom="croix" /></button>
    {:else}
      <span class="rond vide"></span>
    {/if}
    <div class="seg"><Segments etats={[0, 1, 2, 3].map((i) => (i < etape ? 'fait' : i === etape ? 'actif' : 'a-faire'))} label="Étape {etape + 1} sur 4" /></div>
  </header>

  {#key etape}
    <section in:fly={{ x: 40 * sens, duration: dureeAnim(260), delay: dureeAnim(60), easing: cubicOut }} out:fly={{ x: -40 * sens, duration: dureeAnim(150) }}>
      {#if etape === 0}
        <p class="surtitre">Étape 1 sur 4</p>
        <h1>Quel matériel as-tu ?</h1>
        <p class="aide">Le programme n'utilisera que des exercices faisables avec ce que tu coches.</p>
        <div class="choix-grille">
          {#each MATERIEL as m}
            <label class="tuile" class:coche={m.key === 'corps' || materiel.has(m.key)}>
              <input type="checkbox" checked={m.key === 'corps' || materiel.has(m.key)} disabled={m.key === 'corps'}
                onchange={() => (materiel = basculer(materiel, m.key))} />
              <span>{m.label}</span>
              <span class="coche-icone" aria-hidden="true"><Icone nom="check" taille={16} epaisseur={3} /></span>
            </label>
          {/each}
        </div>
      {:else if etape === 1}
        <p class="surtitre">Étape 2 sur 4</p>
        <h1>Combien de jours par semaine ?</h1>
        <div class="pilules" role="radiogroup" aria-label="Jours par semaine">
          {#each [2, 3, 4, 5, 6] as n}
            <label class="pilule" class:coche={nbJours === n}>
              <input type="radio" name="nb" aria-label="{n} jours" checked={nbJours === n} onchange={() => { nbJours = n; if (jours.size > n) jours = new Set([...jours].slice(0, n)); }} />
              <span aria-hidden="true">{n}</span>
            </label>
          {/each}
        </div>
        <p class="decoupage">{DECOUPAGE_TEXTE[nbJours]}</p>
        <h2>Quels jours ?</h2>
        <p class="aide">Choisis {nbJours} jours. {jours.size !== nbJours ? `(${jours.size}/${nbJours})` : ''}</p>
        <div class="semaine">
          {#each JOURS as j, i}
            <label class="jour" class:coche={jours.has(i)}>
              <input type="checkbox" aria-label={j} checked={jours.has(i)} disabled={!jours.has(i) && jours.size >= nbJours}
                onchange={() => (jours = basculer(jours, i))} />
              <span aria-hidden="true">{j.slice(0, 3)}</span>
            </label>
          {/each}
        </div>
      {:else if etape === 2}
        <p class="surtitre">Étape 3 sur 4</p>
        <h1>Combien de temps par séance ?</h1>
        <p class="aide">Repos compris. Ça fixe le nombre d'exercices.</p>
        <div class="liste-choix" role="radiogroup" aria-label="Durée d'une séance">
          {#each DUREES as d}
            <label class="ligne-choix" class:coche={duree === d.v}>
              <input type="radio" name="duree" aria-label="{d.v} min" checked={duree === d.v} onchange={() => (duree = d.v)} />
              <strong>{d.v} min</strong><span>{d.aide}</span>
              <span class="coche-icone" aria-hidden="true"><Icone nom="check" taille={16} epaisseur={3} /></span>
            </label>
          {/each}
        </div>
      {:else}
        <p class="surtitre">Étape 4 sur 4</p>
        <h1>Ton programme</h1>
        <p class="aide">Cycles de 4 semaines. La 1re fois qu'un exercice arrive, tu feras une courte séance test pour trouver ton poids.</p>
        <div class="seances">
          {#each programme.seances as s}
            <article class="carte-seance" data-seance={s.cle}>
              <h2>{s.nom}</h2>
              <ul>
                {#each s.exercices as id (id)}
                  <li data-exercice={id}>
                    <span>{PAR_ID.get(id).nom}</span>
                    <button class="changer" aria-label="Changer {PAR_ID.get(id).nom}" onclick={() => changer(s.cle, id)}><Icone nom="echange" taille={18} /></button>
                  </li>
                {/each}
              </ul>
            </article>
          {/each}
        </div>
      {/if}
    </section>
  {/key}

  <footer>
    {#if etape < 3}
      <Bouton variante="sombre" large disabled={!valide} onclick={() => aller(etape + 1)}>Suivant</Bouton>
    {:else}
      <Bouton variante="principal" large onclick={commencer}>Commencer</Bouton>
    {/if}
  </footer>
</div>

<style>
  .questionnaire { max-width: 560px; margin: 0 auto; min-height: 100dvh; display: flex; flex-direction: column; padding: calc(var(--e-4) + var(--haut)) var(--e-5) 0; }
  header { display: flex; align-items: center; gap: var(--e-4); margin-bottom: 28px; }
  .seg { flex: 1; }
  .rond { width: 44px; height: 44px; border-radius: 50%; border: 0; background: var(--carte); color: var(--encre); box-shadow: var(--ombre); display: flex; align-items: center; justify-content: center; flex: none; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rond:active { transform: scale(.92); }
  .rond.vide { visibility: hidden; }
  section { flex: 1; }
  .surtitre { margin-bottom: 6px; }
  h1 { font-size: var(--t-titre-1); font-weight: var(--g-noir); line-height: 1.15; letter-spacing: -.03em; }
  h2 { font-size: 18px; font-weight: var(--g-noir); margin-top: 28px; }
  .aide { color: var(--doux); margin: var(--e-2) 0 var(--e-5); font-size: var(--t-corps); }
  input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  label { position: relative; cursor: pointer; }
  label:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .coche-icone { display: none; width: 24px; height: 24px; border-radius: 50%; background: var(--accent); color: var(--sur-accent); align-items: center; justify-content: center; margin-left: auto; flex: none; }
  .coche .coche-icone { display: flex; animation: pop var(--d-moyen) var(--courbe-ressort); }
  @keyframes pop { from { transform: scale(.4); } }

  .choix-grille { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .tuile { display: flex; align-items: center; gap: var(--e-2); min-height: 64px; padding: var(--e-3) 14px; background: var(--carte); border: 1.5px solid var(--bord); border-radius: var(--r-bouton); font-weight: var(--g-fort); font-size: var(--t-corps); transition: border-color var(--d-rapide) ease, background-color var(--d-rapide) ease, transform var(--d-rapide) var(--courbe-sortie); }
  .tuile:active { transform: var(--appui); }
  .tuile.coche { border-color: var(--accent); background: var(--accent-doux); }
  .tuile:has(input:disabled) { cursor: default; }

  .pilules { display: grid; grid-template-columns: repeat(5, 1fr); gap: var(--e-2); margin-top: var(--e-5); }
  .pilule { display: flex; align-items: center; justify-content: center; height: 64px; border-radius: var(--r-bouton); background: var(--carte); border: 1.5px solid var(--bord); font-size: var(--t-titre-2); font-weight: var(--g-noir); transition: background-color var(--d-rapide) ease, color var(--d-rapide) ease, transform var(--d-rapide) var(--courbe-sortie); }
  .pilule:active { transform: scale(.94); }
  .pilule.coche { background: var(--inverse); color: var(--sur-inverse); border-color: var(--inverse); }
  .decoupage { margin: var(--e-3) 0 0; font-weight: var(--g-fort); color: var(--accent); }
  .semaine { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
  .jour { display: flex; align-items: center; justify-content: center; height: 56px; border-radius: var(--r-champ); background: var(--carte); border: 1.5px solid var(--bord); font-size: var(--t-petit); font-weight: var(--g-noir); transition: background-color var(--d-rapide) ease, color var(--d-rapide) ease; }
  .jour.coche { background: var(--accent); border-color: var(--accent); color: var(--sur-accent); }
  .jour:has(input:disabled) { opacity: .45; cursor: not-allowed; }

  .liste-choix { display: flex; flex-direction: column; gap: 10px; }
  .ligne-choix { display: flex; align-items: center; gap: var(--e-3); min-height: 68px; padding: 0 18px; background: var(--carte); border: 1.5px solid var(--bord); border-radius: var(--r-tuile); transition: border-color var(--d-rapide) ease, background-color var(--d-rapide) ease; }
  .ligne-choix strong { font-size: var(--t-titre-3); font-weight: var(--g-noir); }
  .ligne-choix span { color: var(--doux); font-weight: var(--g-normal); }
  .ligne-choix.coche { border-color: var(--accent); background: var(--accent-doux); }

  .seances { display: flex; flex-direction: column; gap: var(--e-3); padding-bottom: var(--e-2); }
  .carte-seance { background: var(--carte); border-radius: var(--r-carte); padding: 18px; box-shadow: var(--ombre); }
  .carte-seance h2 { margin: 0 0 var(--e-2); font-size: 18px; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; justify-content: space-between; gap: var(--e-2); min-height: 48px; border-top: 1px solid var(--bord-doux); font-weight: var(--g-normal); font-size: var(--t-corps); }
  li:first-child { border-top: 0; }
  .changer { width: 44px; height: 44px; border: 0; border-radius: 50%; background: none; color: var(--accent); display: flex; align-items: center; justify-content: center; flex: none; transition: background-color var(--d-rapide) ease, transform var(--d-rapide) var(--courbe-sortie); }
  .changer:active { background: var(--accent-doux); transform: rotate(180deg); }

  footer { position: sticky; bottom: 0; padding: var(--e-4) 0 calc(var(--e-4) + var(--bas)); background: linear-gradient(to top, var(--fond) 70%, transparent); }
</style>
