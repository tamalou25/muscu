import { EXERCISES } from '../../data/exercises.js';
import { MUSCLES } from '../../data/referentiel.js';
import { parMuscle } from '../catalog.js';
import { suggestion } from '../progression.js';
import { PAR_ID, LABEL_MUSCLE, LABEL_MATERIEL, esc, img, kg, dateFr } from './util.js';

export function vueMuscles({ store, vue }) {
  const dispo = new Set(store.getMateriel());
  vue.innerHTML = `
    <p class="doux">Choisis un muscle.</p>
    <div class="grille">
      ${MUSCLES.map((m) => {
        const n = parMuscle(EXERCISES, m.key, dispo).length;
        return `<a class="tuile" href="#exercices/${m.key}"><strong>${esc(m.label)}</strong><span class="doux">${n} exercice${n > 1 ? 's' : ''}</span></a>`;
      }).join('')}
    </div>`;
}

export function vueListe({ store, vue }, muscle) {
  const dispo = new Set(store.getMateriel());
  const liste = parMuscle(EXERCISES, muscle, dispo);
  vue.innerHTML = `
    <a class="retour" href="#exercices">‹ Muscles</a>
    <h2>${esc(LABEL_MUSCLE[muscle] ?? muscle)}</h2>
    ${liste.length === 0 ? '<p class="doux">Aucun exercice avec ton matériel. Coche plus de matériel dans Réglages.</p>' : ''}
    <ul class="liste">
      ${liste.map((e) => `
        <li><a class="ex-ligne" href="#exercice/${e.id}">
          <span class="vignette">${img(e)}</span>
          <span><strong>${esc(e.nom)}</strong><br><span class="doux">${e.materiel.map((m) => esc(LABEL_MATERIEL[m])).join(' + ')}</span></span>
        </a></li>`).join('')}
    </ul>`;
}

/** Courbe SVG du poids max par séance. */
function courbe(points) {
  if (points.length < 2) return '';
  const W = 320, H = 120, P = 24;
  const ys = points.map((p) => p.y);
  const min = Math.min(...ys), max = Math.max(...ys);
  const sx = (i) => P + (i * (W - 2 * P)) / (points.length - 1);
  const sy = (y) => (max === min ? H / 2 : H - P - ((y - min) * (H - 2 * P)) / (max - min));
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  return `
    <svg class="courbe" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du poids">
      <path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
      ${points.map((p, i) => `<circle cx="${sx(i)}" cy="${sy(p.y)}" r="3.5" fill="var(--accent)"/>`).join('')}
      <text x="${P}" y="14" class="axe">${kg(max)}</text>
      <text x="${P}" y="${H - 4}" class="axe">${kg(min)}</text>
    </svg>`;
}

export function vueFiche({ store, vue, toast }, id) {
  const e = PAR_ID.get(id);
  if (!e) { vue.innerHTML = '<p>Exercice introuvable.</p><a href="#exercices">Retour</a>'; return; }
  const seances = store.getSeances();
  const histo = seances
    .filter((s) => s.exercices.some((x) => x.exId === id && x.series.length))
    .sort((a, b) => a.date.localeCompare(b.date));
  const sug = suggestion(seances, id);
  const brouillon = store.getBrouillon();

  let texteSug = 'Première fois : commence léger, vise 8 à 12 reps propres.';
  if (sug?.raison === 'progression') texteSug = sug.poids > 0 ? `Prochaine fois : ${kg(sug.poids)} (tu as fait 12 reps partout 💪)` : 'Prochaine fois : passe à une variante plus dure ou ajoute du lest.';
  else if (sug) texteSug = `Prochaine fois : reste à ${kg(sug.poids)} et vise 12 reps sur toutes les séries.`;

  vue.innerHTML = `
    <a class="retour" href="#exercices/${e.muscle}">‹ ${esc(LABEL_MUSCLE[e.muscle])}</a>
    <h2>${esc(e.nom)}</h2>
    ${e.image ? `<div class="photos">${img(e, 0)}${img(e, 1)}</div>` : ''}
    <p class="doux">Muscle : <strong>${esc(LABEL_MUSCLE[e.muscle])}</strong>${e.secondaires.length ? ` · aussi : ${e.secondaires.map((m) => esc(LABEL_MUSCLE[m])).join(', ')}` : ''}<br>
    Matériel : ${e.materiel.map((m) => esc(LABEL_MATERIEL[m])).join(' + ')}</p>
    <ol class="consignes">${e.consignes.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>
    <section class="carte">
      <h3>Mes performances</h3>
      <p class="suggestion">${esc(texteSug)}</p>
      ${courbe(histo.map((s) => ({ y: Math.max(...s.exercices.find((x) => x.exId === id).series.map((r) => r.poids)) })))}
      <ul class="perfs">
        ${histo.slice(-5).reverse().map((s) => `<li><span>${esc(dateFr(s.date))}</span><span>${s.exercices.find((x) => x.exId === id).series.map((r) => `${String(r.poids).replace('.', ',')}×${r.reps}`).join(' · ')}</span></li>`).join('')}
      </ul>
    </section>
    ${brouillon ? '<button class="btn principal" id="ajouter-seance">Ajouter à la séance en cours</button>' : ''}
  `;
  const btn = vue.querySelector('#ajouter-seance');
  if (btn) btn.onclick = () => {
    const b = store.getBrouillon();
    if (b.exercices.some((x) => x.exId === id)) { toast('Déjà dans la séance'); return; }
    b.exercices.push({ exId: id, series: [] });
    store.setBrouillon(b);
    location.hash = '#seance';
  };
}
