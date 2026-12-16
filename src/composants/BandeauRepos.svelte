<script module>
  /** Minuteur de repos partagé (survit aux changements d'écran). */
  export const repos = $state({ fin: 0, total: 0, actif: false, hauteur: 0 });
  export function lancerRepos(secondes) {
    repos.total = secondes;
    repos.fin = Date.now() + secondes * 1000;
    repos.actif = true;
  }
</script>

<script>
  import { fly, slide, fade } from 'svelte/transition';
  import { backOut } from 'svelte/easing';
  import { duree } from '../lib/mouvement.js';
  import { bip, vibrer } from '../lib/son.js';
  import { urlVideo } from '../lib/format.js';
  import { ui, basculerConseils } from '../lib/ui.svelte.js';
  import Icone from './Icone.svelte';
  import PhotoAnimee from './PhotoAnimee.svelte';

  /** prochain : { ex, libelle } (ce qui vient après le repos) ou null. */
  let { prochain = null } = $props();

  let maintenant = $state(Date.now());
  $effect(() => {
    const id = setInterval(() => {
      maintenant = Date.now();
      if (repos.actif && maintenant >= repos.fin) {
        repos.actif = false;
        vibrer([300, 120, 300]);
        bip(880, 0.2); setTimeout(() => bip(1175, 0.3), 220);
      }
    }, 250);
    return () => clearInterval(id);
  });

  const reste = $derived(Math.max(0, Math.ceil((repos.fin - maintenant) / 1000)));
  const ratio = $derived(repos.total ? reste / repos.total : 0);
  const C = 2 * Math.PI * 18;

  // Conseils : les consignes du prochain exercice, une à la fois
  const consignes = $derived(prochain?.ex.consignes ?? []);
  const ouvert = $derived(!!prochain && ui.conseilsRepos);
  let k = $state(0);
  let tic = $state(0); // relance le défilement après un toucher
  $effect(() => { prochain?.ex.id; k = 0; });
  $effect(() => {
    tic;
    if (!ouvert || !repos.actif || consignes.length < 2) return;
    const id = setInterval(() => (k = (k + 1) % consignes.length), 6000);
    return () => clearInterval(id);
  });
  function conseilSuivant() {
    if (consignes.length < 2) return;
    k = (k + 1) % consignes.length;
    tic++;
  }
</script>

{#if repos.actif}
  <div class="bandeau" role="timer" aria-label="Repos" bind:offsetHeight={repos.hauteur} transition:fly={{ y: 120, duration: duree(300), easing: backOut }}>
    {#if ouvert}
      <div class="conseils" id="conseils-repos" transition:slide={{ duration: duree(220) }}>
        <div class="ensuite">
          {#if prochain.ex.image}
            <PhotoAnimee image={prochain.ex.image} alt={prochain.ex.nom} />
          {:else}
            <!-- Pas de photo pour cet exercice : la vidéo prend sa place -->
            <a class="tuile-video" href={urlVideo(prochain.ex.nom)} target="_blank" rel="noopener noreferrer" aria-label="Voir en vidéo">
              <span class="rond-lecture"><Icone nom="lecture" taille={20} /></span>
              Vidéo
            </a>
          {/if}
          <div class="quoi">
            <span class="etiquette">Ensuite · {prochain.libelle}</span>
            <strong>{prochain.ex.nom}</strong>
            {#if prochain.ex.image}
              <a class="video" href={urlVideo(prochain.ex.nom)} target="_blank" rel="noopener noreferrer">
                <Icone nom="lecture" taille={14} /> Voir en vidéo
              </a>
            {/if}
          </div>
        </div>
        {#if consignes.length}
          <button class="conseil" onclick={conseilSuivant} aria-label={consignes.length > 1 ? `Conseil ${k + 1} sur ${consignes.length} : ${consignes[k]}. Conseil suivant` : consignes[0]}>
            <span class="ampoule"><Icone nom="ampoule" taille={18} /></span>
            {#key k}
              <span class="texte-conseil" in:fade={{ duration: duree(250) }}>{consignes[k]}</span>
            {/key}
          </button>
          {#if consignes.length > 1}
            <div class="points" aria-hidden="true">
              {#each consignes as _, i}<span class:actif={i === k}></span>{/each}
            </div>
          {/if}
        {/if}
      </div>
    {/if}
    <div class="minuteur">
      {#if prochain}
        <button class="anneau" onclick={basculerConseils} aria-expanded={ouvert} aria-controls="conseils-repos"
          aria-label={ouvert ? 'Masquer les conseils' : 'Afficher les conseils'}>
          {@render cercle()}
          <span class="chevron"><Icone nom={ouvert ? 'chevron-bas' : 'chevron-haut'} taille={18} epaisseur={2.5} /></span>
        </button>
      {:else}
        <span class="anneau">{@render cercle()}</span>
      {/if}
      <div class="texte">
        <span class="etiquette">Repos</span>
        <span class="temps">{Math.floor(reste / 60)}:{String(reste % 60).padStart(2, '0')}</span>
      </div>
      <button class="plus" onclick={() => { repos.fin += 15000; repos.total += 15; }}>+15 s</button>
      <button class="passer" onclick={() => (repos.actif = false)}>Passer</button>
    </div>
  </div>
{/if}

{#snippet cercle()}
  <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="18" fill="none" stroke="var(--sombre-2)" stroke-width="4" />
    <circle cx="22" cy="22" r="18" fill="none" stroke="var(--accent-clair)" stroke-width="4" stroke-linecap="round"
      stroke-dasharray={C} stroke-dashoffset={C * (1 - ratio)} transform="rotate(-90 22 22)" style="transition: stroke-dashoffset .25s linear" />
  </svg>
{/snippet}

<style>
  .bandeau { position: fixed; left: var(--e-4); right: var(--e-4); bottom: calc(var(--e-4) + var(--bas)); max-width: 528px; margin: 0 auto; z-index: 50; background: var(--sombre); color: #fff; border-radius: var(--r-tuile); box-shadow: var(--ombre-haute); overflow: hidden; }
  .minuteur { padding: var(--e-3) var(--e-3) var(--e-3) var(--e-4); display: flex; align-items: center; gap: var(--e-3); }
  .texte { flex: 1; display: flex; flex-direction: column; }
  .etiquette { font-size: var(--t-legende); color: var(--sur-sombre); font-weight: var(--g-fort); }
  .temps { font-size: 26px; font-weight: var(--g-noir); font-variant-numeric: tabular-nums; letter-spacing: -.02em; line-height: 1.1; }
  button { min-height: 46px; border: 0; border-radius: var(--r-champ); font-weight: var(--g-noir); font-size: var(--t-corps); padding: 0 14px; transition: transform var(--d-rapide) var(--courbe-sortie); }
  button:active { transform: scale(.94); }
  .plus { background: var(--sombre-2); color: #fff; }
  .passer { background: #fff; color: #121417; padding: 0 18px; }

  /* Anneau : bouton qui replie / déplie les conseils (chevron au centre) */
  .anneau { position: relative; width: 44px; height: 44px; min-height: 0; padding: 0; flex: none; background: none; color: var(--sur-sombre); border-radius: 50%; display: block; }
  .anneau svg { display: block; }
  .chevron { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
  button.anneau::after { content: ''; position: absolute; inset: -4px; } /* zone de toucher ≥ 48 px */

  /* Conseils et vidéo */
  .conseils { padding: var(--e-4) var(--e-4) 0; }
  .ensuite { display: flex; gap: var(--e-3); align-items: center; }
  .quoi { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .quoi strong { font-size: 17px; font-weight: var(--g-noir); letter-spacing: -.01em; line-height: 1.2; }
  .video { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; margin-top: 4px; min-height: 32px; padding: 0 12px; border-radius: var(--r-pilule); background: var(--sombre-2); color: #fff; font-size: var(--t-petit); font-weight: var(--g-fort); text-decoration: none; }
  .video:active { transform: scale(.96); }
  .tuile-video { width: 72px; aspect-ratio: 1; flex: none; border-radius: var(--r-champ); background: var(--accent); color: var(--sur-accent); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: var(--t-legende); font-weight: var(--g-noir); text-decoration: none; transition: transform var(--d-rapide) var(--courbe-sortie); }
  .tuile-video:active { transform: scale(.94); }
  .rond-lecture { width: 36px; height: 36px; border-radius: 50%; background: color-mix(in srgb, currentColor 18%, transparent); display: flex; align-items: center; justify-content: center; padding-left: 2px; }
  .conseil { width: 100%; margin-top: var(--e-3); min-height: 56px; padding: 10px var(--e-3); display: flex; align-items: center; gap: var(--e-3); text-align: left; background: var(--sombre-2); color: #fff; font-size: var(--t-petit); font-weight: var(--g-fort); line-height: 1.35; }
  .conseil:active { transform: scale(.98); }
  .ampoule { flex: none; color: var(--accent-clair); display: flex; }
  .texte-conseil { flex: 1; }
  .points { display: flex; justify-content: center; gap: 6px; padding-top: var(--e-2); }
  .points span { width: 6px; height: 6px; border-radius: 50%; background: var(--sombre-2); transition: background var(--d-rapide) ease, width var(--d-rapide) ease; }
  .points span.actif { width: 16px; border-radius: 3px; background: var(--sur-sombre); }
</style>
