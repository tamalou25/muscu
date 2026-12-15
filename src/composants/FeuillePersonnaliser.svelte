<script>
  import Feuille from './Feuille.svelte';
  import Bouton from './Bouton.svelte';
  import Icone from './Icone.svelte';
  import { WIDGETS } from '../lib/widgets.js';
  import { widgets, monter, descendre, afficherMasquer, reinitialiser } from '../lib/ui.svelte.js';
  /** Choisir et ranger les widgets d'un onglet. */
  let { onglet, ouverte, onfermer, titre = 'Personnaliser' } = $props();
  const NOMS = $derived(new Map(WIDGETS[onglet].map((w) => [w.id, w])));
  const liste = $derived(widgets(onglet));
</script>

<Feuille {ouverte} {titre} {onfermer}>
  <p class="aide">Affiche, masque et range les blocs de cet écran.</p>
  <ul>
    {#each liste as w, i (w.id)}
      {@const info = NOMS.get(w.id)}
      <li class:masque={!w.visible}>
        <label class="bascule">
          <input type="checkbox" role="switch" checked={w.visible} disabled={info.fixe} onchange={() => afficherMasquer(onglet, w.id)} />
          <span class="piste" aria-hidden="true"></span>
          <span class="nom">{info.nom}{#if info.fixe}<small>toujours affiché</small>{/if}</span>
        </label>
        <button class="fleche" aria-label="Monter {info.nom}" disabled={i === 0} onclick={() => monter(onglet, w.id)}><Icone nom="haut" taille={18} /></button>
        <button class="fleche" aria-label="Descendre {info.nom}" disabled={i === liste.length - 1} onclick={() => descendre(onglet, w.id)}><Icone nom="bas" taille={18} /></button>
      </li>
    {/each}
  </ul>
  <div class="pile">
    <Bouton variante="principal" large onclick={onfermer}>Terminé</Bouton>
    <Bouton variante="fantome" large onclick={() => reinitialiser(onglet)}>Revenir à l'ordre d'origine</Bouton>
  </div>
</Feuille>

<style>
  .aide { margin: calc(-1 * var(--e-2)) 0 var(--e-3); color: var(--doux); font-size: 14px; }
  ul { list-style: none; margin: 0 0 var(--e-4); padding: 0; max-height: 52vh; overflow-y: auto; }
  li { display: flex; align-items: center; gap: var(--e-1); min-height: 58px; border-top: 1px solid var(--bord-doux); transition: opacity var(--d-rapide) ease; }
  li:first-child { border-top: 0; }
  .bascule { position: relative; flex: 1; display: flex; align-items: center; gap: var(--e-3); min-height: 48px; cursor: pointer; }
  .bascule input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .piste { width: 44px; height: 26px; flex: none; border-radius: var(--r-pilule); background: var(--bord); position: relative; transition: background-color var(--d-moyen) ease; }
  .piste::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,.25); transition: transform var(--d-moyen) var(--courbe-ressort); }
  input:checked + .piste { background: var(--accent); }
  input:checked + .piste::after { transform: translateX(18px); }
  input:disabled + .piste { opacity: .5; }
  input:focus-visible + .piste { box-shadow: var(--anneau); }
  .nom { display: flex; flex-direction: column; font-weight: var(--g-fort); font-size: var(--t-corps); }
  .masque .nom { color: var(--doux); }
  small { font-size: var(--t-legende); color: var(--pale); font-weight: var(--g-normal); }
  .fleche { width: 44px; height: 44px; border-radius: var(--r-champ); border: 0; background: var(--creux); color: var(--encre); display: flex; align-items: center; justify-content: center; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .fleche:active:not(:disabled) { transform: scale(.9); }
  .fleche:disabled { opacity: .35; cursor: default; }
  .pile { display: flex; flex-direction: column; gap: var(--e-2); }
</style>
