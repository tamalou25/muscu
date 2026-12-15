<script>
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { duree } from '../lib/mouvement.js';
  /** Chiffre qui défile jusqu'à sa valeur (instantané si « réduire les animations »). */
  let { valeur, format = (n) => String(Math.round(n)), depuis = 0 } = $props();
  const t = new Tween(depuis, { duration: duree(800), easing: cubicOut });
  $effect(() => { t.target = valeur; });
</script>

<span class="chiffre">{format(t.current)}</span>
