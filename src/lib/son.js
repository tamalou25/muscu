// Son et vibration. iPhone : l'AudioContext doit être créé/débloqué pendant un toucher.
let audio = null;

export function debloquerSon() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { /* pas de son */ }
}

export function bip(freq = 880, duree = 0.25) {
  if (!audio) return;
  try {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duree);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + duree);
  } catch { /* ignore */ }
}

export const vibrer = (motif = 15) => navigator.vibrate?.(motif);

/* Écran allumé pendant la séance */
let verrou = null;
export async function garderEcranAllume() {
  try {
    if ('wakeLock' in navigator && !verrou) {
      verrou = await navigator.wakeLock.request('screen');
      verrou.addEventListener('release', () => { verrou = null; }, { once: true });
    }
  } catch { /* refusé */ }
}
export function libererEcran() { verrou?.release(); verrou = null; }
