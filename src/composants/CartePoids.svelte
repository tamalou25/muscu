<script>
  import { untrack } from 'svelte';
  import { etat, maj } from '../lib/etat.svelte.js';
  import { lirePoidsCorps } from '../lib/niveaux.js';
  import { tendance, pointsPeriode, rythme, versCible, noterPesee, annulerPesee, fixerCible, numeroJour, texteDuree, signe } from '../lib/poids.js';
  import { nombre } from '../lib/format.js';
  import CourbePoids from './CourbePoids.svelte';
  import Feuille from './Feuille.svelte';
  import Bouton from './Bouton.svelte';
  import Icone from './Icone.svelte';
  import { toast } from './Toast.svelte';

  /** Widget « Poids de corps » : pesée du jour, moyenne sur 7 jours, courbe et écart au poids cible. */
  const d = $derived(etat.d);
  const points = $derived(tendance(d.pesees));
  const PERIODES = [['1 mois', 31], ['3 mois', 92], ['Tout', Infinity]];
  let periode = $state(1);
  const visibles = $derived(pointsPeriode(points, PERIODES[periode][1], new Date()));
  const actuel = $derived(points.at(-1)?.moyenne ?? null);
  const variation = $derived(visibles.length >= 2 ? visibles.at(-1).moyenne - visibles[0].moyenne : null);
  const duree = $derived(visibles.length >= 2 ? numeroJour(visibles.at(-1).date) - numeroJour(visibles[0].date) : 0);
  const cible = $derived(d.poidsCible ?? null);
  const parSemaine = $derived(rythme(d.pesees, new Date()));
  const objectif = $derived(versCible(actuel, cible, parSemaine, new Date()));
  const duJour = $derived(points.length && numeroJour(points.at(-1).date) === numeroJour(new Date()) ? points.at(-1) : null);
  const mois = (date) => date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const rythmeTxt = $derived(parSemaine === null ? null : `${signe(parSemaine)}\u00a0kg/sem.`);
  const detailCible = $derived.by(() => {
    if (!objectif || objectif.atteinte) return '';
    const pour = `Cible ${nombre(cible)} kg.`;
    if (objectif.date) return `${pour} Vers ${mois(objectif.date)} à ce rythme (${rythmeTxt}).`;
    if (objectif.lointain) return `${pour} Plus de 2 ans à ce rythme (${rythmeTxt}).`;
    if (parSemaine === null) return `${pour} Pèse-toi sur 2 semaines pour estimer une date.`;
    if (Math.abs(parSemaine) < 0.05) return `${pour} Poids stable ces 4 dernières semaines.`;
    return `${pour} Ta tendance s'en éloigne (${rythmeTxt}).`;
  });

  let saisie = $state('');
  function noter(e) {
    e.preventDefault();
    const kg = lirePoidsCorps(saisie);
    if (kg === null) return toast('Entre un poids entre 30 et 250 kg');
    const res = maj((x) => noterPesee(x, kg, new Date()));
    saisie = '';
    toast(res.remplacee ? 'Pesée du jour corrigée' : 'Pesée notée', { label: 'Annuler', fn: () => maj((x) => annulerPesee(x, res.avant)) }, 5000);
  }

  // Feuille « Poids cible »
  let feuille = $state(false);
  let saisieCible = $state('');
  $effect(() => { if (feuille) untrack(() => { saisieCible = cible ? nombre(cible) : ''; }); });
  function enregistrerCible() {
    const kg = lirePoidsCorps(saisieCible);
    if (kg === null) return toast('Entre un poids entre 30 et 250 kg');
    maj((x) => fixerCible(x, kg));
    feuille = false;
    toast('Poids cible enregistré');
  }
  function retirerCible() {
    const ancienne = cible;
    maj((x) => fixerCible(x, null));
    feuille = false;
    toast('Poids cible retiré', { label: 'Annuler', fn: () => maj((x) => fixerCible(x, ancienne)) });
  }
</script>

<section class="carte" data-poids>
  <div class="titre-carte">
    <h2>Poids de corps</h2>
    {#if points.length}<span class="petit-doux">{points.length} pesée{points.length > 1 ? 's' : ''}</span>{/if}
  </div>

  {#if !points.length}
    <p class="intro"><span class="pastille" aria-hidden="true"><Icone nom="courbe" taille={22} /></span>
      <span>Note ton poids quelques fois par semaine. Je trace ta moyenne sur 7&nbsp;jours&nbsp;: elle gomme les variations d'un jour à l'autre.</span></p>
  {:else}
    <p class="hero" data-poids-actuel>{nombre(actuel)}<span class="unite-hero">kg</span></p>
    <p class="sous">Moyenne sur 7 jours{#if variation !== null && duree > 0}, <strong>{signe(variation)} kg</strong> en {texteDuree(duree)}{/if}</p>

    {#if points.length >= 2}
      {#key `${periode}-${points.length}`}<CourbePoids points={visibles} {cible} />{/key}
      <div class="choix-periode" role="group" aria-label="Période">
        {#each PERIODES as [lib], i}
          <button aria-pressed={periode === i} onclick={() => (periode = i)}>{lib}</button>
        {/each}
      </div>
    {:else}
      <p class="petit-vide">La courbe apparaît à ta 2e pesée, un autre jour.</p>
    {/if}

    <div class="bloc-cible" data-cible>
      <span class="pastille petite" class:ok={objectif?.atteinte} aria-hidden="true"><Icone nom={objectif?.atteinte ? 'check' : 'cible'} taille={18} epaisseur={objectif?.atteinte ? 3 : 2} /></span>
      <span class="txt">
        {#if objectif}
          <strong>{objectif.atteinte ? `Cible atteinte : ${nombre(cible)} kg` : `Encore ${signe(objectif.reste)} kg`}</strong>
          {#if detailCible}<span>{detailCible}</span>{/if}
        {:else}
          <strong>Pas de poids cible</strong>
          <span>{rythmeTxt ? `Rythme sur 4 semaines : ${rythmeTxt}.` : 'Fixe-en un pour voir le chemin qui reste.'}</span>
        {/if}
      </span>
      <button class="modifier" onclick={() => (feuille = true)}>{cible ? 'Modifier' : 'Fixer'}<span class="sr"> le poids cible</span></button>
    </div>
  {/if}

  <form class="pesee" onsubmit={noter}>
    <label for="pesee-jour">{duJour ? `Pesée du jour : ${nombre(duJour.kg)} kg` : 'Pesée du jour'}</label>
    <div class="rang">
      <input id="pesee-jour" inputmode="decimal" placeholder={points.length ? nombre(points.at(-1).kg) : d.profil?.poidsCorps ? nombre(d.profil.poidsCorps) : 'ex. 70'} bind:value={saisie} autocomplete="off" />
      <span class="unite">kg</span>
      <button type="submit">{duJour ? 'Corriger' : 'Noter'}</button>
    </div>
  </form>
  <p class="note">Pèse-toi au réveil, avant de manger. Ta dernière pesée sert aussi à tes niveaux de force.</p>
</section>

<Feuille ouverte={feuille} titre="Poids cible" onfermer={() => (feuille = false)}>
  <div class="formulaire" data-feuille-cible>
    <label class="champ">
      <span class="etiquette">Le poids que tu vises</span>
      <span class="saisie"><input id="poids-cible" type="text" inputmode="decimal" autocomplete="off" placeholder={actuel ? nombre(Math.round(actuel)) : 'ex. 70'} bind:value={saisieCible} /><span class="u">kg</span></span>
    </label>
    <p class="aide">Je compare ta moyenne sur 7 jours à ce poids et j'estime quand tu l'atteindras, à ton rythme actuel.</p>
    <div class="pile">
      <Bouton variante="principal" large onclick={enregistrerCible}>Enregistrer</Bouton>
      {#if cible}<Bouton variante="danger" large onclick={retirerCible}>Retirer la cible</Bouton>{/if}
    </div>
  </div>
</Feuille>

<style>
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: var(--e-3); }
  .titre-carte { display: flex; justify-content: space-between; align-items: baseline; gap: var(--e-2); }
  h2 { font-size: var(--t-base); font-weight: var(--g-noir); margin-bottom: 10px; }
  .petit-doux { color: var(--doux); font-size: var(--t-legende); font-weight: var(--g-fort); }

  .intro { margin: 0 0 var(--e-3); display: flex; gap: var(--e-3); align-items: flex-start; color: var(--doux); font-size: var(--t-corps); line-height: 1.45; }
  .pastille { flex: none; width: 44px; height: 44px; border-radius: 50%; background: var(--accent-doux); color: var(--accent); display: flex; align-items: center; justify-content: center; }
  .pastille.petite { width: 34px; height: 34px; }
  .pastille.ok { background: var(--ok-doux); color: var(--ok); }

  .hero { margin: 0; font-size: var(--t-titre-1); font-weight: var(--g-noir); letter-spacing: -.03em; line-height: 1.05; font-variant-numeric: tabular-nums; color: var(--encre); }
  .unite-hero { margin-left: 4px; font-size: var(--t-sous-titre); letter-spacing: 0; color: var(--doux); font-weight: var(--g-fort); }
  .sous { margin: 4px 0 var(--e-3); font-size: var(--t-petit); color: var(--doux); }
  .sous strong { color: var(--encre); font-weight: var(--g-noir); font-variant-numeric: tabular-nums; }
  .petit-vide { margin: 0 0 var(--e-3); color: var(--doux); font-size: 14px; }

  .choix-periode { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; margin-top: 14px; background: var(--creux); border-radius: var(--r-champ); padding: 3px; }
  .choix-periode button { min-height: 36px; border: 0; border-radius: 11px; background: transparent; font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); transition: background-color var(--d-moyen) ease, color var(--d-moyen) ease; }
  .choix-periode button[aria-pressed='true'] { background: var(--carte); color: var(--encre); font-weight: var(--g-noir); box-shadow: 0 1px 2px rgba(0, 0, 0, .08); }

  .bloc-cible { display: flex; align-items: center; gap: 10px; margin-top: var(--e-3); padding: 12px 12px 12px 14px; border-radius: var(--r-tuile); background: var(--creux); }
  .bloc-cible .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .bloc-cible strong { font-size: var(--t-corps); font-weight: var(--g-noir); color: var(--encre); font-variant-numeric: tabular-nums; }
  .bloc-cible .txt span { font-size: 12.5px; color: var(--doux); line-height: 1.35; }
  .modifier { flex: none; min-height: 40px; padding: 0 14px; border-radius: var(--r-pilule); border: 0; background: var(--carte); color: var(--accent); font-weight: var(--g-noir); font-size: var(--t-petit); box-shadow: 0 1px 2px rgba(0, 0, 0, .08); transition: transform var(--d-rapide) var(--courbe-sortie); }
  .modifier:active { transform: scale(.94); }

  .pesee { display: flex; flex-direction: column; gap: var(--e-2); margin-top: var(--e-4); padding-top: var(--e-4); border-top: 1px solid var(--bord-doux); }
  .pesee label { font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--encre); }
  .rang { display: flex; align-items: center; gap: var(--e-2); }
  .rang input { width: 96px; min-height: 46px; border-radius: var(--r-champ); border: 1.5px solid var(--bord); background: var(--carte); padding: 0 12px; font-size: var(--t-base); font-weight: var(--g-noir); font-variant-numeric: tabular-nums; outline: none; }
  .rang input:focus { border-color: var(--accent); box-shadow: var(--anneau); }
  .unite { color: var(--doux); font-weight: var(--g-fort); }
  .rang button { margin-left: auto; min-height: 46px; padding: 0 var(--e-5); border-radius: var(--r-bouton); border: 0; background: var(--accent); color: var(--sur-accent); font-weight: var(--g-noir); transition: transform var(--d-rapide) var(--courbe-sortie); }
  .rang button:active { transform: var(--appui); }
  .note { margin: var(--e-2) 0 0; font-size: 12.5px; color: var(--pale); }

  .formulaire { display: flex; flex-direction: column; gap: 14px; }
  .champ { display: flex; flex-direction: column; gap: 6px; }
  .etiquette { font-size: var(--t-petit); font-weight: var(--g-fort); color: var(--doux); }
  .saisie { position: relative; display: block; }
  .saisie input { width: 100%; height: 54px; border-radius: var(--r-champ); border: 1.5px solid var(--bord); background: var(--carte); padding: 0 48px 0 14px; font-size: 19px; font-weight: var(--g-noir); font-variant-numeric: tabular-nums; outline: none; transition: border-color var(--d-rapide) ease; }
  .saisie input:focus { border-color: var(--accent); box-shadow: var(--anneau); }
  .u { position: absolute; right: var(--e-3); top: 50%; transform: translateY(-50%); font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--pale); pointer-events: none; }
  .aide { margin: 0; font-size: var(--t-petit); color: var(--doux); line-height: 1.45; }
  .pile { display: flex; flex-direction: column; gap: var(--e-2); margin-top: var(--e-1); }
</style>
