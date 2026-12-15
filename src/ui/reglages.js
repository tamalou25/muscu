import { MATERIEL } from '../../data/referentiel.js';
import { esc } from './util.js';

export function vueReglages(ctx) {
  const { store, vue, naviguer } = ctx;
  const premier = !store.estConfigure();
  const dispo = new Set(store.getMateriel());
  const { repos } = store.getReglages();

  vue.innerHTML = `
    <section class="carte">
      <h2>${premier ? 'Quel matériel as-tu ?' : 'Mon matériel'}</h2>
      <p class="doux">L'appli ne te propose que les exercices faisables avec ce que tu coches.</p>
      <div class="cases">
        ${MATERIEL.map((m) => `
          <label class="case">
            <input type="checkbox" data-materiel="${m.key}" ${m.key === 'corps' || dispo.has(m.key) ? 'checked' : ''} ${m.key === 'corps' ? 'disabled' : ''}>
            <span>${esc(m.label)}</span>
          </label>`).join('')}
      </div>
      <button class="btn principal" id="enregistrer-materiel">${premier ? "C'est parti" : 'Enregistrer'}</button>
    </section>
    ${premier ? '' : `
    <section class="carte">
      <h2>Repos entre les séries</h2>
      <select id="repos">
        ${[60, 90, 120, 180].map((s) => `<option value="${s}" ${s === repos ? 'selected' : ''}>${s} s</option>`).join('')}
      </select>
    </section>
    <section class="carte">
      <h2>Sauvegarde</h2>
      <p class="doux">Tes données restent sur ce téléphone. Exporte-les de temps en temps (changement de téléphone, nettoyage du navigateur…).</p>
      <div class="ligne-btn">
        <button class="btn" id="exporter">Exporter</button>
        <label class="btn">Importer<input type="file" id="importer" accept="application/json,.json" hidden></label>
      </div>
      <p id="msg-import" class="doux" role="status"></p>
    </section>
    <section class="carte">
      <h2>Zone dangereuse</h2>
      <button class="btn danger" id="effacer">Tout effacer</button>
    </section>`}
  `;

  vue.querySelector('#enregistrer-materiel').onclick = () => {
    const choix = [...vue.querySelectorAll('input[data-materiel]:checked')].map((i) => i.dataset.materiel);
    store.setMateriel(choix);
    if (premier) naviguer('#exercices');
    else ctx.toast('Matériel enregistré');
  };
  if (premier) return;

  vue.querySelector('#repos').onchange = (e) => store.setReglages({ repos: Number(e.target.value) });

  vue.querySelector('#exporter').onclick = () => {
    const blob = new Blob([store.exporter()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `muscu-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000); // révoquer tout de suite annule le téléchargement sur certains navigateurs
  };

  vue.querySelector('#importer').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!confirm('Remplacer toutes tes données par celles du fichier ?')) return;
    const r = store.importer(await f.text());
    vue.querySelector('#msg-import').textContent = r.ok ? 'Import réussi.' : `Import refusé : ${r.erreur}`;
    if (r.ok) vueReglages(ctx);
  };

  vue.querySelector('#effacer').onclick = () => {
    if (!confirm('Effacer toutes les séances et réglages ? Cette action est définitive.')) return;
    store.effacerTout();
    naviguer('#reglages');
  };
}
