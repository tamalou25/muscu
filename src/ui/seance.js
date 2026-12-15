import { EXERCISES } from '../../data/exercises.js';
import { MUSCLES } from '../../data/referentiel.js';
import { genererSeance, TEMPLATES, SERIES_DEFAUT } from '../generator.js';
import { parMuscle } from '../catalog.js';
import { parsePoids, parseReps, suggestion, dernieresSeries } from '../progression.js';
import { PAR_ID, LABEL_MUSCLE, esc, img, kg, nouvelId } from './util.js';

const NOMS = { A: 'Haut du corps – poussée', B: 'Dos et bras – tirage', C: 'Jambes', libre: 'Séance libre' };

function seriesInitiales(seances, exId, nb = SERIES_DEFAUT.series) {
  const sug = suggestion(seances, exId);
  const poids = sug ? String(sug.poids).replace('.', ',') : '';
  return Array.from({ length: nb }, () => ({ poids, reps: '', fait: false }));
}

function texteDernier(seances, exId) {
  const sug = suggestion(seances, exId);
  if (!sug) return 'Première fois';
  const der = dernieresSeries(seances, exId).map((s) => `${String(s.poids).replace('.', ',')}×${s.reps}`).join(' · ');
  if (sug.raison === 'progression') return `Dernière fois : ${der} → ${sug.poids > 0 ? `monte à ${kg(sug.poids)}` : 'variante plus dure'}`;
  return `Dernière fois : ${der} → vise 12 reps partout`;
}

/* ---------- Minuteur de repos (hors de la vue, survit aux re-rendus) ---------- */
let minuteur = null;

// Un seul AudioContext, débloqué lors d'un appui (iPhone : le son créé dans un minuteur est muet sinon)
let audio = null;
function debloquerSon() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { /* pas de son possible */ }
}

function bip() {
  try {
    const ac = audio;
    if (!ac) return;
    const o = ac.createOscillator();
    o.frequency.value = 880;
    o.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + 0.3);
  } catch { /* pas de son possible */ }
}

function arreterMinuteur() {
  if (!minuteur) return;
  clearInterval(minuteur.id);
  minuteur.el.remove();
  minuteur = null;
}

function lancerMinuteur(secondes) {
  arreterMinuteur();
  const fin = Date.now() + secondes * 1000;
  const el = document.createElement('div');
  el.className = 'minuteur';
  el.innerHTML = '<span class="temps"></span><button class="btn">Passer</button>';
  document.body.append(el);
  el.querySelector('button').onclick = arreterMinuteur;
  const tick = () => {
    const reste = Math.max(0, Math.round((fin - Date.now()) / 1000));
    el.querySelector('.temps').textContent = `Repos ${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}`;
    if (reste === 0) {
      navigator.vibrate?.([300, 100, 300]);
      bip();
      arreterMinuteur();
    }
  };
  minuteur = { el, id: setInterval(tick, 250) };
  tick();
}

/* ---------- Vues ---------- */
export function vueSeance(ctx) {
  const { store } = ctx;
  if (store.getBrouillon()) return vueActive(ctx);
  vueChoix(ctx);
}

function vueChoix(ctx) {
  const { store, vue } = ctx;
  const derniere = [...store.getSeances()].sort((a, b) => b.date.localeCompare(a.date))[0];
  const ordre = ['A', 'B', 'C'];
  const proposee = derniere && ordre.includes(derniere.type) ? ordre[(ordre.indexOf(derniere.type) + 1) % 3] : 'A';
  vue.innerHTML = `
    <p class="doux">Choisis ta séance. ${derniere ? `Conseillée aujourd'hui : <strong>${proposee}</strong>.` : ''}</p>
    ${ordre.map((t) => `
      <button class="btn choix ${t === proposee ? 'principal' : ''}" data-type="${t}">
        Séance ${t}<br><small>${esc(NOMS[t])} · ${TEMPLATES[t].map((m) => esc(LABEL_MUSCLE[m])).join(', ')}</small>
      </button>`).join('')}
    <button class="btn choix" data-type="libre">Séance libre<br><small>Tu choisis tes exercices</small></button>
  `;
  vue.querySelectorAll('[data-type]').forEach((b) => {
    b.onclick = () => {
      const type = b.dataset.type;
      const seances = store.getSeances();
      const exercices = type === 'libre' ? [] :
        genererSeance(type, new Set(store.getMateriel())).exercices.map((x) => ({ exId: x.exId, series: seriesInitiales(seances, x.exId, x.series) }));
      store.setBrouillon({ type, debut: new Date().toISOString(), exercices });
      ctx.wakeLock();
      vueActive(ctx);
    };
  });
}

function vueActive(ctx) {
  const { store, vue } = ctx;
  const b = store.getBrouillon();
  // Exercice disparu de la base (mise à jour de l'appli) : on le retire du brouillon
  const connus = b.exercices.filter((x) => PAR_ID.has(x.exId));
  if (connus.length !== b.exercices.length) { b.exercices = connus; store.setBrouillon(b); }
  const seances = store.getSeances();
  const dispo = new Set(store.getMateriel());
  const sauver = () => store.setBrouillon(b);

  vue.innerHTML = `
    <h2>${b.type === 'libre' ? 'Séance libre' : `Séance ${esc(b.type)}`}</h2>
    ${b.exercices.length === 0 ? '<p class="doux">Ajoute un exercice pour commencer.</p>' : ''}
    ${b.exercices.map((x, i) => {
      const e = PAR_ID.get(x.exId);
      const aCommence = x.series.some((s) => s.fait);
      return `
      <article class="carte ex-seance" data-ex="${esc(x.exId)}" data-i="${i}">
        <header class="ex-tete">
          <span class="vignette">${img(e)}</span>
          <div><a href="#exercice/${esc(x.exId)}"><strong>${esc(e.nom)}</strong></a><br><span class="doux">${esc(texteDernier(seances, x.exId))}</span></div>
        </header>
        <div class="series">
          <div class="serie-tete"><span>#</span><span>Poids total (kg)</span><span>Reps</span><span></span></div>
          ${x.series.map((s, j) => `
            <div class="serie" data-j="${j}" data-fait="${s.fait}">
              <span>${j + 1}</span>
              <input class="poids" inputmode="decimal" value="${esc(s.poids)}" placeholder="kg" aria-label="Poids série ${j + 1}">
              <input class="reps" inputmode="numeric" value="${esc(s.reps)}" placeholder="8-12" aria-label="Reps série ${j + 1}">
              <button class="valider" aria-label="Valider la série ${j + 1}">✓</button>
            </div>`).join('')}
        </div>
        <div class="ligne-btn">
          <button class="btn petit" data-action="serie">+ série</button>
          ${aCommence ? '' : '<button class="btn petit" data-action="changer">Changer</button>'}
          <button class="btn petit" data-action="retirer">Retirer</button>
        </div>
      </article>`;
    }).join('')}
    <details class="carte" id="ajout">
      <summary>+ Ajouter un exercice</summary>
      <select id="ajout-muscle">
        <option value="">Choisir un muscle…</option>
        ${MUSCLES.map((m) => `<option value="${m.key}">${esc(m.label)}</option>`).join('')}
      </select>
      <ul class="liste" id="ajout-liste"></ul>
    </details>
    <div class="ligne-btn fin">
      <button class="btn principal" id="terminer">Terminer la séance</button>
      <button class="btn danger" id="abandonner">Abandonner</button>
    </div>
  `;

  vue.querySelectorAll('.ex-seance').forEach((carte) => {
    const x = b.exercices[Number(carte.dataset.i)];
    carte.querySelectorAll('.serie[data-j]').forEach((ligne) => {
      const s = x.series[Number(ligne.dataset.j)];
      const ip = ligne.querySelector('.poids');
      const ir = ligne.querySelector('.reps');
      // Une série validée puis modifiée en valeur invalide repasse en « non validée »
      const modif = () => {
        s.poids = ip.value;
        s.reps = ir.value;
        if (s.fait && (parsePoids(s.poids) === null || parseReps(s.reps) === null)) {
          s.fait = false;
          ligne.dataset.fait = 'false';
        }
        sauver();
      };
      ip.oninput = modif;
      ir.oninput = modif;
      ligne.querySelector('.valider').onclick = () => {
        if (s.fait) { s.fait = false; ligne.dataset.fait = 'false'; sauver(); return; }
        const p = parsePoids(ip.value);
        const r = parseReps(ir.value);
        ip.classList.toggle('invalide', p === null);
        ir.classList.toggle('invalide', r === null);
        if (p === null || r === null) return;
        Object.assign(s, { poids: String(p).replace('.', ','), reps: String(r), fait: true });
        ip.value = s.poids;
        ligne.dataset.fait = 'true';
        // Pré-remplir la série suivante avec le même poids
        const suiv = x.series[Number(ligne.dataset.j) + 1];
        if (suiv && !suiv.fait && !suiv.poids) {
          suiv.poids = s.poids;
          const l2 = ligne.nextElementSibling;
          if (l2) l2.querySelector('.poids').value = s.poids;
        }
        sauver();
        debloquerSon();
        lancerMinuteur(store.getReglages().repos);
      };
    });
    carte.querySelector('[data-action="serie"]').onclick = () => {
      const der = x.series[x.series.length - 1];
      x.series.push({ poids: der?.poids ?? '', reps: '', fait: false });
      sauver(); vueActive(ctx);
    };
    const chg = carte.querySelector('[data-action="changer"]');
    if (chg) chg.onclick = () => {
      const muscle = PAR_ID.get(x.exId).muscle;
      const pris = new Set(b.exercices.map((y) => y.exId));
      const options = parMuscle(EXERCISES, muscle, dispo).filter((e) => !pris.has(e.id));
      if (options.length === 0) { ctx.toast('Pas d\'autre exercice possible pour ce muscle'); return; }
      const e = options[Math.floor(Math.random() * options.length)];
      x.exId = e.id;
      x.series = seriesInitiales(seances, e.id, x.series.length);
      sauver(); vueActive(ctx);
    };
    carte.querySelector('[data-action="retirer"]').onclick = () => {
      if (x.series.some((s) => s.fait) && !confirm('Retirer cet exercice et ses séries ?')) return;
      b.exercices.splice(Number(carte.dataset.i), 1);
      sauver(); vueActive(ctx);
    };
  });

  const selMuscle = vue.querySelector('#ajout-muscle');
  selMuscle.onchange = () => {
    const pris = new Set(b.exercices.map((y) => y.exId));
    const liste = selMuscle.value ? parMuscle(EXERCISES, selMuscle.value, dispo).filter((e) => !pris.has(e.id)) : [];
    const ul = vue.querySelector('#ajout-liste');
    ul.innerHTML = liste.map((e) => `<li><button class="ex-ligne" data-ajout="${e.id}"><span class="vignette">${img(e)}</span><span>${esc(e.nom)}</span></button></li>`).join('');
    ul.querySelectorAll('[data-ajout]').forEach((btn) => {
      btn.onclick = () => {
        b.exercices.push({ exId: btn.dataset.ajout, series: seriesInitiales(seances, btn.dataset.ajout) });
        sauver(); vueActive(ctx);
      };
    });
  };

  vue.querySelector('#terminer').onclick = () => {
    const exercices = b.exercices
      .map((x) => ({
        exId: x.exId,
        series: x.series
          .filter((s) => s.fait)
          .map((s) => ({ poids: parsePoids(s.poids), reps: parseReps(s.reps) }))
          .filter((s) => s.poids !== null && s.reps !== null),
      }))
      .filter((x) => x.series.length > 0);
    if (exercices.length === 0) { ctx.toast('Aucune série validée (bouton ✓)'); return; }
    store.ajouterSeance({ id: nouvelId(), date: new Date().toISOString(), type: b.type, exercices });
    store.setBrouillon(null);
    arreterMinuteur();
    ctx.libererWakeLock();
    ctx.naviguer('#historique');
  };

  vue.querySelector('#abandonner').onclick = () => {
    if (!confirm('Abandonner la séance ? Les séries ne seront pas enregistrées.')) return;
    store.setBrouillon(null);
    arreterMinuteur();
    ctx.libererWakeLock();
    vueChoix(ctx);
  };
}
