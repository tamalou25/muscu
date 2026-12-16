<script>
  /** Icônes au trait (24×24). */
  let { nom, taille = 20, epaisseur = 2, label = null } = $props();

  const CHEMINS = {
    retour: 'M15 18l-6-6 6-6',
    suivant: 'M9 18l6-6-6-6',
    check: 'M5 12l5 5 9-10',
    plus: 'M12 5v14M5 12h14',
    croix: 'M6 6l12 12M18 6L6 18',
    chrono: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2.5M10 2h4',
    haltere: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12',
    accueil: 'M4 11l8-7 8 7M6 9.5V20h12V9.5',
    liste: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    courbe: 'M4 19l5-6 4 3 7-9M4 4v15h16',
    reglages: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4',
    haut: 'M12 19V5M5 12l7-7 7 7',
    bas: 'M12 5v14M19 12l-7 7-7-7',
    egal: 'M5 9h14M5 15h14',
    poubelle: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    eclair: 'M13 3L4 14h7l-1 7 9-11h-7l1-7z',
    calendrier: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    fiole: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9',
    trophee: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8',
    echange: 'M7 4L4 7l3 3M4 7h13M17 20l3-3-3-3M20 17H7',
    telecharger: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    envoyer: 'M12 20V9M7 14l5-5 5 5M5 4h14',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
    lune: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
    grille: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
    fleche: 'M5 12h14M13 6l6 6-6 6',
    flamme: 'M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.4-2.4-5.6-3.9-7.8-.5 2-1.6 3.2-2.8 3.6.3-2.9-.8-5.6-3.3-7.6 0 3.6-4.5 6.4-4.5 11.8C4 18.4 7.6 21 12 21z',
    cible: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
    lecture: 'M8 5.5v13l10.5-6.5z',
    'chevron-haut': 'M6 15l6-6 6 6',
    'chevron-bas': 'M6 9l6 6 6-6',
    ampoule: 'M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z',
  };
</script>

<svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={epaisseur}
  stroke-linecap="round" stroke-linejoin="round"
  role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
  <path d={CHEMINS[nom]} />
</svg>
