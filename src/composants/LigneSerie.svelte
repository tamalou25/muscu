<script>
  import Icone from './Icone.svelte';
  /** Une ligne de série : poids (sauf poids du corps), reps, bouton ✓. */
  let { numero, serie, sansPoids = false, repsVisees = '', courante = false, onpoids, onreps, onvalider } = $props();
</script>

<div class="serie" class:courante data-fait={serie.fait ? 'true' : 'false'}>
  <span class="num" aria-hidden="true">{numero}</span>
  {#if !sansPoids}
    <label class="champ">
      <input class="poids" type="text" inputmode="decimal" autocomplete="off" aria-label="Série {numero} : poids en kg"
        value={serie.poids} oninput={(e) => onpoids(e.currentTarget.value)} />
      <span class="unite">kg</span>
    </label>
    <span class="fois" aria-hidden="true">×</span>
  {/if}
  <label class="champ" class:large={sansPoids}>
    <input class="reps" type="text" inputmode="numeric" autocomplete="off" aria-label="Série {numero} : répétitions"
      placeholder={repsVisees} value={serie.reps} oninput={(e) => onreps(e.currentTarget.value)} />
    <span class="unite">reps</span>
  </label>
  <button class="valider" class:fait={serie.fait} aria-label={serie.fait ? `Annuler la série ${numero}` : `Valider la série ${numero}`}
    aria-pressed={serie.fait} onclick={onvalider}>
    <Icone nom="check" taille={22} epaisseur={3} />
  </button>
</div>
{#if serie.aFond}
  <p class="afond"><Icone nom="eclair" taille={14} /> Dernière série à fond : fais-en le plus possible</p>
{/if}

<style>
  .serie { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
  .num { width: 22px; font-weight: 800; color: var(--pale); font-size: 14px; text-align: center; }
  .courante .num { color: var(--accent); }
  .champ { flex: 1; position: relative; display: block; }
  input { width: 100%; height: 52px; border-radius: var(--r-champ); border: 1.5px solid var(--bord); background: var(--fond);
    padding: 0 40px 0 14px; font-size: 19px; font-weight: 800; font-variant-numeric: tabular-nums; outline: none; transition: border-color .15s, background .15s; }
  input:focus { border-color: var(--accent); background: var(--carte); }
  input::placeholder { color: #A9ADB5; font-weight: 700; }
  .unite { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); font-size: 12px; font-weight: 700; color: var(--pale); pointer-events: none; }
  .fois { color: var(--pale); font-weight: 700; }
  .valider { width: 52px; height: 52px; flex: none; border-radius: 16px; border: 1.5px solid var(--bord); background: var(--carte); color: #C3C6CC;
    display: flex; align-items: center; justify-content: center; transition: background .15s, color .15s, transform .12s; }
  .courante .valider { border-color: var(--accent); color: var(--accent); }
  .valider:active { transform: scale(.94); }
  .valider.fait { background: var(--accent); border-color: var(--accent); color: #fff; }
  [data-fait='true'] input { background: var(--accent-doux); border-color: transparent; color: #1E3A8A; }
  .afond { margin: 0 0 4px 30px; font-size: 12.5px; font-weight: 700; color: var(--accent); display: flex; align-items: center; gap: 4px; }
</style>
