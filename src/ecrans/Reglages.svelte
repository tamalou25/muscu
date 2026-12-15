<script>
  import { etat, maj, stockage, recharger } from '../lib/etat.svelte.js';
  import { creerStockage } from '../lib/stockage.js';
  import { MATERIEL } from '../lib/catalog.js';
  import { JOURS_LONGS } from '../lib/format.js';
  import Questionnaire from './Questionnaire.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import Feuille from '../composants/Feuille.svelte';
  import Icone from '../composants/Icone.svelte';
  import { toast } from '../composants/Toast.svelte';

  const d = $derived(etat.d);
  const MAT = new Map(MATERIEL.map((m) => [m.key, m.label]));
  const REPOS = [60, 90, 120, 180];
  const texteRepos = (s) => (s < 120 ? `${s} s` : `${s / 60} min`);

  let refaire = $state(false);       // feuille de confirmation
  let questionnaire = $state(false); // questionnaire affiché
  let effacer = $state(false);
  let aImporter = $state(null);      // { json, nb }
  let champFichier;

  function exporter() {
    const blob = new Blob([stockage.exporter()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `muscu-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async function choisirFichier(e) {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = ''; // pour pouvoir rechoisir le même fichier
    if (!f) return;
    const json = await f.text();
    // Validation à blanc, sans toucher aux vraies données
    const memoire = new Map();
    const essai = creerStockage({ getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, v) }).importer(json);
    if (!essai.ok) return toast(essai.erreur, null, 5000);
    aImporter = { json, nb: JSON.parse(memoire.get('muscu.v2')).seances.length };
  }

  function importer() {
    const res = stockage.importer(aImporter.json);
    aImporter = null;
    recharger();
    toast(res.ok ? 'Import réussi' : res.erreur);
  }

  function toutEffacer() {
    effacer = false;
    stockage.effacer();
    recharger();
    location.hash = '#/';
  }
</script>

{#if questionnaire}
  <div class="plein">
    <Questionnaire initial={d.profil} onfini={() => { questionnaire = false; location.hash = '#/'; toast('Nouveau programme prêt'); }} onannuler={() => (questionnaire = false)} />
  </div>
{:else}
  <div class="ecran" data-ecran="reglages">
    <h1>Réglages</h1>

    <section class="carte">
      <h2>Mon programme</h2>
      <dl>
        <dt>Matériel</dt><dd>{d.profil.materiel.map((m) => MAT.get(m)).join(', ') || 'Poids du corps'}</dd>
        <dt>Jours</dt><dd>{d.profil.jours.map((j) => JOURS_LONGS[j]).join(', ')}</dd>
        <dt>Durée</dt><dd>{d.profil.duree} min par séance</dd>
        <dt>Position</dt><dd>Cycle {d.programme.cycle} · semaine {d.programme.semaine} sur 4</dd>
      </dl>
      <Bouton large onclick={() => (refaire = true)}><Icone nom="echange" taille={18} /> Modifier mon programme</Bouton>
    </section>

    <section class="carte">
      <h2>Repos entre les séries</h2>
      <div class="choix" role="radiogroup" aria-label="Repos entre les séries">
        {#each REPOS as r}
          <label class:actif={d.profil.repos === r}>
            <input type="radio" name="repos" value={r} checked={d.profil.repos === r} onchange={() => maj((x) => { x.profil.repos = r; })} />
            {texteRepos(r)}
          </label>
        {/each}
      </div>
    </section>

    <section class="carte">
      <h2>Mes données</h2>
      <p class="aide">Tout est enregistré sur ce téléphone. Exporte de temps en temps pour garder une copie.</p>
      <div class="pile">
        <Bouton large onclick={exporter}><Icone nom="telecharger" taille={18} /> Exporter une sauvegarde</Bouton>
        <Bouton large onclick={() => champFichier.click()}><Icone nom="envoyer" taille={18} /> Importer une sauvegarde</Bouton>
        <input bind:this={champFichier} type="file" accept="application/json,.json" hidden onchange={choisirFichier} />
      </div>
    </section>

    <section class="carte">
      <Bouton variante="danger" large onclick={() => (effacer = true)}><Icone nom="poubelle" taille={18} /> Tout effacer</Bouton>
    </section>

    <p class="version">Muscu · v2</p>
  </div>

  <Feuille ouverte={refaire} titre="Modifier le programme ?" onfermer={() => (refaire = false)}>
    <p class="texte">Ton historique et tes charges sont gardés. Le programme repart en semaine 1 d'un nouveau cycle.</p>
    <div class="pile">
      <Bouton variante="principal" large onclick={() => { refaire = false; questionnaire = true; }}>Continuer</Bouton>
      <Bouton variante="fantome" large onclick={() => (refaire = false)}>Annuler</Bouton>
    </div>
  </Feuille>

  <Feuille ouverte={aImporter !== null} titre="Importer cette sauvegarde ?" onfermer={() => (aImporter = null)}>
    <p class="texte">Elle contient {aImporter?.nb ?? 0} séance{aImporter?.nb > 1 ? 's' : ''} et remplace toutes tes données actuelles.</p>
    <div class="pile">
      <Bouton variante="principal" large onclick={importer}>Importer</Bouton>
      <Bouton variante="fantome" large onclick={() => (aImporter = null)}>Annuler</Bouton>
    </div>
  </Feuille>

  <Feuille ouverte={effacer} titre="Tout effacer ?" onfermer={() => (effacer = false)}>
    <p class="texte">Séances, records et programme seront supprimés de ce téléphone. Impossible de revenir en arrière.</p>
    <div class="pile">
      <Bouton variante="danger" large onclick={toutEffacer}>Effacer définitivement</Bouton>
      <Bouton variante="fantome" large onclick={() => (effacer = false)}>Annuler</Bouton>
    </div>
  </Feuille>
{/if}

<style>
  /* Le questionnaire passe au-dessus de la barre d'onglets */
  .plein { position: fixed; inset: 0; z-index: 45; background: var(--fond); overflow-y: auto; }
  h1 { font-size: 30px; font-weight: 800; margin-bottom: 16px; }
  h2 { font-size: 16px; font-weight: 800; margin-bottom: 12px; }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: 12px; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 8px 14px; margin: 0 0 16px; font-size: 14px; }
  dt { color: var(--doux); font-weight: 600; }
  dd { margin: 0; font-weight: 700; }
  .choix { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .choix label { min-height: 48px; border-radius: 14px; border: 1.5px solid var(--bord); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 15px; cursor: pointer; }
  .choix label.actif { background: var(--accent); border-color: var(--accent); color: #fff; }
  .choix input { position: absolute; opacity: 0; pointer-events: none; }
  .choix label:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .aide { margin: -4px 0 14px; color: var(--doux); font-size: 14px; }
  .pile { display: flex; flex-direction: column; gap: 8px; }
  .texte { margin: -6px 0 18px; color: var(--doux); }
  .version { text-align: center; color: var(--pale); font-size: 12px; margin-top: 24px; }
</style>
