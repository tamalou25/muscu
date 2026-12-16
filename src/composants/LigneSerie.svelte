<script>
  import Icone from './Icone.svelte';
  /** Une ligne de série : poids (sauf poids du corps), reps, bouton ✓. */
  let { numero, serie, sansPoids = false, repsVisees = '', courante = false, record = null, onpoids, onreps, onvalider } = $props();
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
{#if record}
  <p class="record" data-record-direct><span class="pastille"><Icone nom="trophee" taille={14} /></span> {record}</p>
{/if}
{#if serie.aFond}
  <p class="afond"><Icone nom="eclair" taille={14} /> Dernière série à fond : fais-en le plus possible</p>
{/if}

<style>
  .serie { display: flex; align-items: center; gap: var(--e-2); padding: 6px 0; }
  .num { width: 22px; font-weight: var(--g-noir); color: var(--pale); font-size: 14px; text-align: center; transition: color var(--d-rapide) ease; }
  .courante .num { color: var(--accent); }
  .champ { flex: 1; position: relative; display: block; }
  input { width: 100%; height: 54px; border-radius: var(--r-champ); border: 1.5px solid transparent; background: var(--creux);
    padding: 0 40px 0 14px; font-size: 19px; font-weight: var(--g-noir); font-variant-numeric: tabular-nums; outline: none;
    transition: border-color var(--d-rapide) ease, background-color var(--d-rapide) ease, color var(--d-rapide) ease; }
  .courante input { border-color: var(--bord); background: var(--carte); }
  input:focus { border-color: var(--accent); background: var(--carte); box-shadow: var(--anneau); }
  input::placeholder { color: var(--pale); font-weight: var(--g-fort); }
  .unite { position: absolute; right: var(--e-3); top: 50%; transform: translateY(-50%); font-size: var(--t-legende); font-weight: var(--g-fort); color: var(--pale); pointer-events: none; }
  .fois { color: var(--pale); font-weight: var(--g-fort); }
  .valider { width: 54px; height: 54px; flex: none; border-radius: var(--r-bouton); border: 1.5px solid var(--bord); background: var(--carte); color: var(--pale);
    display: flex; align-items: center; justify-content: center; transition: background-color var(--d-rapide) ease, color var(--d-rapide) ease, border-color var(--d-rapide) ease, transform var(--d-rapide) var(--courbe-sortie); }
  .courante .valider { border-color: var(--accent); color: var(--accent); }
  .valider:active { transform: scale(.92); }
  .valider.fait { background: var(--accent); border-color: var(--accent); color: var(--sur-accent); animation: pop var(--d-moyen) var(--courbe-ressort); }
  @keyframes pop { 0% { transform: scale(.8); } 100% { transform: scale(1); } }
  [data-fait='true'] input { background: var(--accent-doux); border-color: transparent; color: var(--accent-fort); }
  .record { margin: 2px 0 var(--e-2) 30px; display: flex; align-items: center; gap: var(--e-2); font-size: 13px; font-weight: var(--g-noir); color: var(--record); animation: record 700ms var(--courbe-ressort) both; }
  .record .pastille { width: 24px; height: 24px; flex: none; border-radius: 50%; background: var(--record-doux); display: flex; align-items: center; justify-content: center; }
  @keyframes record { 0% { opacity: 0; transform: translateY(-4px) scale(.9); } 60% { opacity: 1; transform: scale(1.04); } }
  [data-fait='true']:has(+ .record) input { background: var(--record-doux); color: var(--record); }
  .afond { margin: 0 0 var(--e-1) 30px; font-size: 12.5px; font-weight: var(--g-fort); color: var(--accent); display: flex; align-items: center; gap: var(--e-1); }
</style>
