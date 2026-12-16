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
  import { ui, choisirTheme, choisirHeureRappel } from '../lib/ui.svelte.js';
  import { lirePoidsCorps } from '../lib/niveaux.js';
  import { noterPesee } from '../lib/poids.js';
  import { fichierRappels, texteJours, heureValide, ALERTE_MIN } from '../lib/rappels.js';

  const THEMES = [['auto', 'Auto'], ['clair', 'Clair'], ['sombre', 'Sombre']];

  const d = $derived(etat.d);
  const MAT = new Map(MATERIEL.map((m) => [m.key, m.label]));
  const REPOS = [60, 90, 120, 180];
  const texteRepos = (s) => (s < 120 ? `${s} s` : `${s / 60} min`);

  let refaire = $state(false);       // feuille de confirmation
  let questionnaire = $state(false); // questionnaire affiché
  let effacer = $state(false);
  let aImporter = $state(null);      // { json, nb }
  let champFichier;

  function telecharger(blob, nom) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nom;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function exporter() {
    telecharger(new Blob([stockage.exporter()], { type: 'application/json' }), `muscu-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`);
  }

  /* ---------- Rappels de séance (.ics) ---------- */
  const NOM_ICS = 'rappels-muscu.ics';
  const fichierIcs = (texte) => new File([texte], NOM_ICS, { type: 'text/calendar' });
  // iPhone / iPad : depuis l'écran d'accueil le téléchargement ne fait rien, et un .ics téléchargé ne s'ouvre pas
  // dans Calendrier. Le menu de partage marche partout ; Mail est la voie sûre (pièce jointe → « Tout ajouter »).
  const estIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const viaPartage = estIOS && !!navigator.canShare?.({ files: [fichierIcs('')] });
  const jours = $derived(d.profil.jours ?? []);
  let heure = $state(ui.heureRappel);
  const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  function changerHeure() {
    if (heureValide(heure)) choisirHeureRappel(heure);
    else heure = ui.heureRappel; // champ vidé : on remet la dernière heure
  }

  async function ajouterAgenda() {
    if (!heureValide(heure)) heure = ui.heureRappel;
    choisirHeureRappel(heure);
    const texte = fichierRappels({ jours, heure, duree: d.profil.duree, url: new URL(import.meta.env.BASE_URL, location.href).href });
    if (viaPartage) {
      try { await navigator.share({ files: [fichierIcs(texte)] }); return; } catch (e) {
        if (e?.name === 'AbortError') return; // partage annulé
      }
    }
    telecharger(new Blob([texte], { type: 'text/calendar' }), NOM_ICS);
    toast('Ouvre le fichier pour l’ajouter à ton agenda');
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

  let poids = $state(d.profil?.poidsCorps ? String(d.profil.poidsCorps).replace('.', ',') : '');
  function enregistrerPoids() {
    if (poids.trim() === '') { maj((x) => { x.profil.poidsCorps = null; }); return; }
    const p = lirePoidsCorps(poids);
    if (p === null) return toast('Entre un poids entre 30 et 250 kg');
    maj((x) => noterPesee(x, p, new Date()));
    toast('Poids de corps enregistré');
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
    <h1 class="titre-ecran">Réglages</h1>

    <section class="carte">
      <h2>Mon programme</h2>
      <dl>
        <dt>Matériel</dt><dd>{d.profil.materiel.map((m) => MAT.get(m)).join(', ') || 'Poids du corps'}</dd>
        <dt>Jours</dt><dd>{d.profil.jours.map((j) => JOURS_LONGS[j]).join(', ')}</dd>
        <dt>Durée</dt><dd>{d.profil.duree} min par séance</dd>
        <dt>Position</dt><dd>Cycle {d.programme.cycle}, semaine {d.programme.semaine} sur 4</dd>
      </dl>
      <Bouton large onclick={() => (refaire = true)}><Icone nom="echange" taille={18} /> Modifier mon programme</Bouton>
    </section>

    <section class="carte" data-rappels>
      <h2>Rappels de séance</h2>
      {#if jours.length}
        <p class="aide">{majuscule(texteJours(jours))} dans ton agenda, avec une alerte {ALERTE_MIN} min avant.</p>
        <div class="heure">
          <label for="reglage-heure">Heure de la séance</label>
          <input id="reglage-heure" type="time" bind:value={heure} onchange={changerHeure} required />
        </div>
        <Bouton large onclick={ajouterAgenda}><Icone nom="calendrier" taille={18} /> Ajouter à mon agenda</Bouton>
        <p class="aide apres">
          {#if viaPartage}Dans le menu de partage, choisis Mail et envoie-toi le fichier, puis touche la pièce jointe et «&nbsp;Tout&nbsp;ajouter&nbsp;».{/if}
          Pour changer d'heure, supprime d'abord l'ancien rappel.
        </p>
      {:else}
        <p class="aide apres">Choisis tes jours d'entraînement dans ton programme pour activer les rappels.</p>
      {/if}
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
      <h2><label for="reglage-poids">Poids de corps</label></h2>
      <div class="poids">
        <input id="reglage-poids" inputmode="decimal" placeholder="ex. 60" bind:value={poids} onchange={enregistrerPoids} autocomplete="off" />
        <span>kg</span>
      </div>
      <p class="aide apres">Sert à tes niveaux de force. Chaque changement compte comme la pesée du jour, dans ta courbe de poids (Progrès).</p>
    </section>

    <section class="carte">
      <h2>Apparence</h2>
      <div class="choix trois" role="radiogroup" aria-label="Apparence">
        {#each THEMES as [v, t]}
          <label class:actif={ui.theme === v}>
            <input type="radio" name="theme" value={v} checked={ui.theme === v} onchange={() => choisirTheme(v)} />
            {t}
          </label>
        {/each}
      </div>
      <p class="aide apres">Auto suit le réglage clair / sombre du téléphone.</p>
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

    <p class="version">Muscu v4, <a href="licences.txt" target="_blank" rel="noopener">crédits et licences</a></p>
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
  h1 { margin-bottom: var(--e-4); }
  h2 { font-size: var(--t-base); font-weight: var(--g-noir); margin-bottom: var(--e-3); }
  .carte { background: var(--carte); border-radius: var(--r-carte); box-shadow: var(--ombre); padding: 18px; margin-top: var(--e-3); }
  dl { display: grid; grid-template-columns: auto 1fr; gap: var(--e-2) 14px; margin: 0 0 var(--e-4); font-size: 14px; }
  dt { color: var(--doux); font-weight: var(--g-normal); }
  dd { margin: 0; font-weight: var(--g-fort); }
  .choix { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; background: var(--creux); border-radius: var(--r-champ); padding: 4px; }
  .choix.trois { grid-template-columns: repeat(3, 1fr); }
  .choix label { position: relative; min-height: 44px; border-radius: 11px; display: flex; align-items: center; justify-content: center; font-weight: var(--g-fort); font-size: var(--t-corps); color: var(--doux); cursor: pointer; transition: background-color var(--d-moyen) ease, color var(--d-moyen) ease, transform var(--d-rapide) var(--courbe-sortie); }
  .choix label:active { transform: scale(.96); }
  .choix label.actif { background: var(--carte); color: var(--encre); font-weight: var(--g-noir); box-shadow: 0 1px 3px rgba(0, 0, 0, .1); }
  .choix input { position: absolute; opacity: 0; pointer-events: none; }
  .choix label:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .aide { margin: -4px 0 14px; color: var(--doux); font-size: 14px; }
  .aide.apres { margin: 10px 0 0; font-size: var(--t-petit); }
  .poids { display: flex; align-items: center; gap: var(--e-2); color: var(--doux); font-weight: var(--g-fort); }
  .poids input { width: 110px; min-height: 48px; border-radius: var(--r-champ); border: 1px solid var(--bord); background: var(--creux); padding: 0 14px; font-size: var(--t-base); font-weight: var(--g-noir); color: var(--encre); }
  .heure { display: flex; align-items: center; justify-content: space-between; gap: var(--e-3); margin-bottom: var(--e-4); }
  .heure label { color: var(--doux); font-weight: var(--g-fort); font-size: 14px; }
  .heure input { min-width: 112px; min-height: 48px; border-radius: var(--r-champ); border: 1px solid var(--bord); background: var(--creux); padding: 0 14px; font: inherit; font-size: var(--t-base); font-weight: var(--g-noir); color: var(--encre); font-variant-numeric: tabular-nums; text-align: center; }
  .pile { display: flex; flex-direction: column; gap: var(--e-2); }
  .texte { margin: -6px 0 18px; color: var(--doux); }
  .version { text-align: center; color: var(--pale); font-size: var(--t-legende); margin-top: var(--e-6); }
  .version a { color: var(--pale); }
</style>
