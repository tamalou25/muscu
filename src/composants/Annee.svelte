<script>
  import Icone from './Icone.svelte';
  /**
   * « Ton année à la salle » : les 12 derniers mois, un carré par jour, plus foncé quand il y a plus de séries.
   * Toucher un jour affiche son détail ; les lecteurs d'écran ont le total par mois.
   */
  let { calendrier, serie, nomDe = () => 'Séance' } = $props();

  let choisi = $state(null);
  const parCle = $derived(new Map(calendrier.mois.flatMap((m) => m.jours.map((j) => [j.cle, j]))));
  const jour = $derived(choisi ? parCle.get(choisi) : null);

  const date = (cle) => { const [a, m, j] = cle.split('-').map(Number); return new Date(a, m - 1, j); };
  const libMois = (m, i) => {
    const court = new Date(m.annee, m.mois, 1).toLocaleDateString('fr-FR', { month: 'short' });
    return i === 0 || m.mois === 0 ? `${court} ${m.annee}` : court;
  };
  const moisLong = (m) => new Date(m.annee, m.mois, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const libJour = (cle) => date(cle).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const seancesDuMois = (m) => m.jours.reduce((t, j) => t + j.seances.length, 0);

  function viser(e) {
    const cle = e.target.closest?.('[data-cle]')?.dataset.cle;
    if (cle && !parCle.get(cle)?.futur) choisi = cle;
  }
</script>

<div class="annee">
  <div class="chiffres">
    <div class="chiffre-bloc">
      <strong>{calendrier.totalSeances}</strong>
      <span>{calendrier.totalSeances > 1 ? 'séances' : 'séance'}</span>
    </div>
    <div class="chiffre-bloc" class:active={serie.actuelle > 0}>
      <strong><Icone nom="flamme" taille={18} />{serie.actuelle}</strong>
      <span>{serie.actuelle > 1 ? "semaines d'affilée" : "semaine d'affilée"}</span>
    </div>
    <div class="chiffre-bloc">
      <strong>{serie.record}</strong>
      <span>meilleure série</span>
    </div>
  </div>

  <!-- Grille visuelle : le détail au clavier et au lecteur d'écran passe par la liste par mois ci-dessous -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="mois-grille" aria-hidden="true" onclick={viser} onpointermove={(e) => e.pointerType === 'mouse' && viser(e)}>
    {#each calendrier.mois as m, i (`${m.annee}-${m.mois}`)}
      <div class="mois">
        <span class="lib">{libMois(m, i)}</span>
        <div class="jours">
          {#each { length: m.decalage } as _}<i class="trou"></i>{/each}
          {#each m.jours as j (j.cle)}
            <i data-cle={j.cle} class="n{j.niveau}" class:futur={j.futur} class:auj={j.aujourdhui} class:choisi={j.cle === choisi}></i>
          {/each}
        </div>
      </div>
    {/each}
  </div>

  <div class="lecture" aria-live="polite">
    {#if jour}
      <p><strong>{libJour(jour.cle)}</strong>{jour.seances.length ? ` : ${pluriel(jour.seances.length, 'séance')}, ${pluriel(jour.series, 'série')}` : ' : repos'}</p>
      {#each jour.seances as id (id)}
        <a href="#/progres/{id}">{nomDe(id)} <Icone nom="suivant" taille={16} /></a>
      {/each}
    {:else}
      <p class="aide">Touche un jour pour voir ce que tu as fait.</p>
    {/if}
  </div>

  <div class="echelle" aria-hidden="true">
    <span>Séries dans la journée</span>
    <span class="cases">0{#each [0, 1, 2, 3, 4] as n}<i class="n{n}"></i>{/each}26+</span>
  </div>

  <ul class="sr">
    {#each calendrier.mois as m (`${m.annee}-${m.mois}`)}<li>{moisLong(m)} : {pluriel(seancesDuMois(m), 'séance')}</li>{/each}
  </ul>
</div>

<style>
  .chiffres { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--e-2); margin: var(--e-1) 0 var(--e-4); }
  .chiffre-bloc { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: var(--r-champ); background: var(--creux); }
  .chiffre-bloc strong { display: inline-flex; align-items: center; gap: 3px; font-size: var(--t-titre-3); font-weight: var(--g-noir); letter-spacing: -.02em; line-height: 1.15; }
  .chiffre-bloc :global(svg) { color: var(--pale); }
  .chiffre-bloc.active :global(svg) { color: var(--record); }
  .chiffre-bloc span { font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--doux); line-height: 1.25; }

  .mois-grille { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 12px; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .lib { display: block; margin-bottom: 5px; font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--doux); }
  .jours { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
  i { display: block; aspect-ratio: 1; border-radius: 3px; background: var(--creux); }
  .n1 { background: var(--cal-1); }
  .n2 { background: var(--cal-2); }
  .n3 { background: var(--cal-3); }
  .n4 { background: var(--cal-4); }
  .trou { background: none; }
  .futur { background: none; box-shadow: inset 0 0 0 1px var(--bord-doux); }
  .auj { box-shadow: inset 0 0 0 1.5px var(--encre); }
  .choisi { position: relative; z-index: 1; outline: 2px solid var(--encre); outline-offset: 1px; }

  .lecture { min-height: 44px; display: flex; flex-wrap: wrap; align-items: center; gap: var(--e-1) var(--e-3); margin-top: var(--e-3); padding: var(--e-2) var(--e-3); border-radius: var(--r-champ); background: var(--creux); }
  .lecture p { margin: 0; font-size: var(--t-petit); color: var(--doux); }
  .lecture p::first-letter { text-transform: uppercase; }
  .lecture strong { color: var(--encre); font-weight: var(--g-fort); }
  .lecture a { display: inline-flex; align-items: center; gap: 2px; min-height: 32px; font-size: var(--t-petit); font-weight: var(--g-fort); text-decoration: none; }

  .echelle { display: flex; justify-content: space-between; align-items: center; gap: var(--e-2); margin-top: var(--e-3); font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--pale); }
  .cases { display: inline-flex; align-items: center; gap: 3px; font-variant-numeric: tabular-nums; }
  .cases i { width: 12px; }
  .cases i:first-child { margin-left: 3px; }
  .cases i:last-child { margin-right: 3px; }
</style>
