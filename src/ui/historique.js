import { PAR_ID, esc, dateFr, volume, kg } from './util.js';

export function vueHistorique({ store, vue }) {
  const seances = [...store.getSeances()].sort((a, b) => b.date.localeCompare(a.date));
  const faits = new Map();
  for (const s of seances) for (const x of s.exercices) faits.set(x.exId, (faits.get(x.exId) ?? 0) + 1);

  vue.innerHTML = `
    ${store.getBrouillon() ? '<a class="btn principal" href="#seance">Reprendre la séance en cours</a>' : ''}
    <h2>Mes séances</h2>
    ${seances.length === 0 ? '<p class="doux">Aucune séance pour l\'instant. Lance-toi dans l\'onglet Séance !</p>' : ''}
    <ul class="liste">
      ${seances.map((s) => `
        <li><a class="seance-item" href="#historique/${esc(s.id)}">
          <strong>${esc(dateFr(s.date))} · ${s.type === 'libre' ? 'Libre' : `Séance ${esc(s.type)}`}</strong>
          <span class="doux">${s.exercices.length} exercice${s.exercices.length > 1 ? 's' : ''} · ${s.exercices.reduce((t, x) => t + x.series.length, 0)} séries · ${kg(Math.round(volume(s)))} soulevés</span>
        </a></li>`).join('')}
    </ul>
    ${faits.size ? `
    <h2>Progression par exercice</h2>
    <ul class="liste">
      ${[...faits].sort((a, b) => b[1] - a[1]).map(([id, n]) => PAR_ID.get(id) ? `<li><a class="ex-ligne" href="#exercice/${esc(id)}"><span>${esc(PAR_ID.get(id).nom)}</span><span class="doux">${n}×</span></a></li>` : '').join('')}
    </ul>` : ''}
  `;
}

export function vueDetailSeance({ store, vue, naviguer }, id) {
  const s = store.getSeances().find((x) => x.id === id);
  if (!s) { naviguer('#historique'); return; }
  vue.innerHTML = `
    <a class="retour" href="#historique">‹ Historique</a>
    <h2>${esc(dateFr(s.date))} · ${s.type === 'libre' ? 'Libre' : `Séance ${esc(s.type)}`}</h2>
    ${s.exercices.map((x) => `
      <section class="carte">
        <a href="#exercice/${esc(x.exId)}"><strong>${esc(PAR_ID.get(x.exId)?.nom ?? x.exId)}</strong></a>
        <ul class="perfs">${x.series.map((r, i) => `<li><span>Série ${i + 1}</span><span>${kg(r.poids)} × ${r.reps}</span></li>`).join('')}</ul>
      </section>`).join('')}
    <button class="btn danger" id="supprimer">Supprimer cette séance</button>
  `;
  vue.querySelector('#supprimer').onclick = () => {
    if (!confirm('Supprimer cette séance ?')) return;
    store.supprimerSeance(id);
    naviguer('#historique');
  };
}
