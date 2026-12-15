<script>
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { duree } from './lib/mouvement.js';
  import { appliquerTheme } from './lib/ui.svelte.js';
  import { etat } from './lib/etat.svelte.js';
  import { estConfigure } from './lib/actions.js';
  import Questionnaire from './ecrans/Questionnaire.svelte';
  import Accueil from './ecrans/Accueil.svelte';
  import Exercices from './ecrans/Exercices.svelte';
  import Fiche from './ecrans/Fiche.svelte';
  import Progres from './ecrans/Progres.svelte';
  import DetailSeance from './ecrans/DetailSeance.svelte';
  import Reglages from './ecrans/Reglages.svelte';
  import Seance from './ecrans/Seance.svelte';
  import Recap from './ecrans/Recap.svelte';
  import BarreOnglets from './composants/BarreOnglets.svelte';
  import Toast from './composants/Toast.svelte';
  import MiseAJour from './composants/MiseAJour.svelte';

  appliquerTheme();
  let hash = $state(location.hash || '#/');
  $effect(() => {
    const maj = () => { hash = location.hash || '#/'; window.scrollTo(0, 0); };
    window.addEventListener('hashchange', maj);
    return () => window.removeEventListener('hashchange', maj);
  });

  const ROUTES = [
    [/^#\/exercices\/(\w+)$/, 'exercices', Exercices, (m) => ({ muscle: m[1] })],
    [/^#\/exercices$/, 'exercices', Exercices, () => ({})],
    [/^#\/exercice\/([\w-]+)$/, 'exercices', Fiche, (m) => ({ id: m[1] })],
    [/^#\/progres\/([\w-]+)$/, 'progres', DetailSeance, (m) => ({ id: m[1] })],
    [/^#\/progres$/, 'progres', Progres, () => ({})],
    [/^#\/reglages$/, 'reglages', Reglages, () => ({})],
    [/^#\/seance$/, null, Seance, () => ({})],
    [/^#\/recap$/, null, Recap, () => ({})],
  ];

  const route = $derived.by(() => {
    for (const [re, onglet, Comp, props] of ROUTES) {
      const m = hash.match(re);
      if (m) return { onglet, Comp, props: props(m) };
    }
    return { onglet: 'accueil', Comp: Accueil, props: {} };
  });
</script>

{#if !estConfigure(etat.d)}
  <Questionnaire initial={etat.d.profil} onfini={() => { location.hash = '#/'; }} />
{:else}
  {#key hash}
    <div in:fly={{ y: 14, duration: duree(280), easing: cubicOut, opacity: 0 }}>
      <route.Comp {...route.props} />
    </div>
  {/key}
  {#if route.onglet}
    <BarreOnglets actif={route.onglet} />
  {/if}
{/if}
<Toast />
<MiseAJour />
