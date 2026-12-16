// Rappels de séance : un fichier .ics (iCalendar, RFC 5545) à ajouter à l'agenda du téléphone.
// Un seul événement qui se répète chaque semaine aux jours du programme, avec une alerte avant.
// Heures « flottantes » (sans fuseau) : 18:00 reste 18:00 là où est le téléphone, été comme hiver.
import { JOURS_LONGS } from './format.js';

export const HEURE_DEFAUT = '18:00';
export const ALERTE_MIN = 15;
const JOURS_ICS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']; // même ordre que JOURS_LONGS (lundi = 0)

export const heureValide = (h) => typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);

/** « lundi, mercredi et vendredi » */
export function texteJours(jours) {
  const noms = [...jours].sort((a, b) => a - b).map((j) => JOURS_LONGS[j]);
  return noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}` : (noms[0] ?? '');
}

/** Prochaine séance (date locale) à partir de maintenant, ou null sans jour. */
export function premiereSeance(jours, heure, maintenant = new Date()) {
  const [h, m] = heure.split(':').map(Number);
  for (let i = 0; i <= 7; i++) {
    const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + i, h, m);
    if (jours.includes((d.getDay() + 6) % 7) && d > maintenant) return d;
  }
  return null;
}

/** Texte iCalendar échappé (RFC 5545, 3.3.11). */
export const echapper = (t) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Plie une ligne à 75 octets UTF-8 au plus, sans couper un caractère (RFC 5545, 3.1). */
export function plier(ligne) {
  const enc = new TextEncoder();
  const morceaux = [];
  let cur = '';
  let taille = 0;
  for (const c of ligne) {
    const n = enc.encode(c).length;
    // Les lignes de suite commencent par une espace : 74 octets utiles
    if (taille + n > (morceaux.length ? 74 : 75)) { morceaux.push(cur); cur = ''; taille = 0; }
    cur += c;
    taille += n;
  }
  morceaux.push(cur);
  return morceaux.join('\r\n ');
}

const deux = (n) => String(n).padStart(2, '0');
const dateLocale = (d) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}T${deux(d.getHours())}${deux(d.getMinutes())}00`;
const dateUTC = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

/**
 * Contenu du fichier .ics.
 * @param {{ jours: number[], heure: string, duree?: number|null, url: string, maintenant?: Date }} o
 */
export function fichierRappels({ jours, heure, duree, url, maintenant = new Date() }) {
  const debut = premiereSeance(jours, heure, maintenant);
  const fin = new Date(debut.getTime() + (duree || 60) * 60000);
  const tri = [...jours].sort((a, b) => a - b);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Muscu//Rappels de séance//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // Même identifiant à chaque fois, version croissante : un agenda qui le gère remplace l'ancien rappel
    `UID:rappel-seance@${new URL(url).host}`,
    `SEQUENCE:${Math.floor(maintenant.getTime() / 60000)}`,
    `DTSTAMP:${dateUTC(maintenant)}`,
    `DTSTART:${dateLocale(debut)}`,
    `DTEND:${dateLocale(fin)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${tri.map((j) => JOURS_ICS[j]).join(',')}`,
    `SUMMARY:${echapper('Séance de muscu')}`,
    `DESCRIPTION:${echapper('Ouvre Muscu pour lancer ta séance.')}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${echapper(`Séance de muscu dans ${ALERTE_MIN} min`)}`,
    `TRIGGER:-PT${ALERTE_MIN}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].map(plier).join('\r\n') + '\r\n';
}
