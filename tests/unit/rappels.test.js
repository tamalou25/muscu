import { describe, it, expect } from 'vitest';
import { heureValide, premiereSeance, texteJours, echapper, plier, fichierRappels, HEURE_DEFAUT } from '../../src/lib/rappels.js';
import { lirePrefs } from '../../src/lib/prefs.js';

// Mercredi 16 décembre 2026, 9 h (heure locale)
const MERCREDI_9H = new Date(2026, 11, 16, 9, 0);
const octets = (s) => new TextEncoder().encode(s).length;
const lignes = (ics) => ics.split('\r\n');
// Déplie les lignes (RFC 5545 3.1) pour lire les propriétés
const proprietes = (ics) => ics.replace(/\r\n /g, '').split('\r\n');

describe('heureValide', () => {
  it('accepte HH:MM de 00:00 à 23:59', () => {
    for (const h of ['00:00', '07:30', '18:00', '23:59']) expect(heureValide(h), h).toBe(true);
  });
  it('refuse le reste', () => {
    for (const h of ['24:00', '7:30', '18h00', '18:60', '', null, undefined, 1800]) expect(heureValide(h), String(h)).toBe(false);
  });
  it('heure par défaut valide', () => expect(heureValide(HEURE_DEFAUT)).toBe(true));
});

describe('premiereSeance', () => {
  it("aujourd'hui si c'est un jour d'entraînement et que l'heure n'est pas passée", () => {
    expect(premiereSeance([0, 2, 4], '18:00', MERCREDI_9H)).toEqual(new Date(2026, 11, 16, 18, 0));
  });
  it("le jour d'entraînement suivant si l'heure est passée", () => {
    expect(premiereSeance([0, 2, 4], '07:30', MERCREDI_9H)).toEqual(new Date(2026, 11, 18, 7, 30));
  });
  it('un seul jour, déjà passé : la semaine suivante', () => {
    expect(premiereSeance([2], '08:00', MERCREDI_9H)).toEqual(new Date(2026, 11, 23, 8, 0));
  });
  it('lundi = 0, dimanche = 6', () => {
    expect(premiereSeance([6], '10:00', MERCREDI_9H)).toEqual(new Date(2026, 11, 20, 10, 0));
    expect(premiereSeance([0], '10:00', MERCREDI_9H)).toEqual(new Date(2026, 11, 21, 10, 0));
  });
  it('aucun jour : null', () => expect(premiereSeance([], '18:00', MERCREDI_9H)).toBeNull());
});

describe('texteJours', () => {
  it('liste en français, dans l’ordre de la semaine', () => {
    expect(texteJours([4, 0, 2])).toBe('lundi, mercredi et vendredi');
    expect(texteJours([1, 3])).toBe('mardi et jeudi');
    expect(texteJours([5])).toBe('samedi');
  });
});

describe('format iCalendar', () => {
  it('échappe \\ ; , et les retours à la ligne', () => {
    expect(echapper('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne');
  });
  it('plie à 75 octets sans couper un caractère accentué', () => {
    const longue = 'DESCRIPTION:' + 'é'.repeat(80);
    const plie = plier(longue);
    for (const l of plie.split('\r\n')) expect(octets(l)).toBeLessThanOrEqual(75);
    expect(plie.split('\r\n').slice(1).every((l) => l.startsWith(' '))).toBe(true);
    expect(plie.replace(/\r\n /g, '')).toBe(longue);
  });
  it('ligne courte inchangée', () => expect(plier('SUMMARY:Séance')).toBe('SUMMARY:Séance'));
});

describe('fichierRappels', () => {
  const base = { jours: [0, 2, 4], heure: '18:00', duree: 45, url: 'https://tamalou25.github.io/muscu/', maintenant: MERCREDI_9H };
  const ics = fichierRappels(base);
  const p = proprietes(ics);

  it('un calendrier avec un seul événement récurrent', () => {
    expect(p[0]).toBe('BEGIN:VCALENDAR');
    expect(p).toContain('VERSION:2.0');
    expect(p.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(1);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
  it('lignes en CRLF de 75 octets au plus', () => {
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    for (const l of lignes(ics)) expect(octets(l)).toBeLessThanOrEqual(75);
  });
  it('jours et heure du programme, en heure locale (sans fuseau)', () => {
    expect(p).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR');
    expect(p).toContain('DTSTART:20261216T180000');
    expect(p).toContain('DTEND:20261216T184500');
  });
  it('la durée de la séance peut passer minuit', () => {
    const q = proprietes(fichierRappels({ ...base, heure: '23:30', duree: 75 }));
    expect(q).toContain('DTSTART:20261216T233000');
    expect(q).toContain('DTEND:20261217T004500');
  });
  it('alerte 15 min avant', () => {
    expect(p).toContain('BEGIN:VALARM');
    expect(p).toContain('ACTION:DISPLAY');
    expect(p).toContain('TRIGGER:-PT15M');
  });
  it('titre, lien vers l’appli et identifiant stable', () => {
    expect(p).toContain('SUMMARY:Séance de muscu');
    expect(p).toContain('URL:https://tamalou25.github.io/muscu/');
    expect(p).toContain('UID:rappel-seance@tamalou25.github.io');
    expect(p.find((l) => l.startsWith('DTSTAMP:'))).toBe(`DTSTAMP:${MERCREDI_9H.toISOString().replace(/[-:]|\.\d{3}/g, '')}`);
  });
  it('un nouveau fichier remplace l’ancien (numéro de version croissant)', () => {
    const seq = (x) => Number(proprietes(x).find((l) => l.startsWith('SEQUENCE:')).slice(9));
    const plusTard = fichierRappels({ ...base, maintenant: new Date(2026, 11, 17, 9, 0) });
    expect(seq(plusTard)).toBeGreaterThan(seq(ics));
    expect(Number.isInteger(seq(ics)) && seq(ics) < 2 ** 31).toBe(true);
  });
  it('durée inconnue : 1 h', () => {
    expect(proprietes(fichierRappels({ ...base, duree: null }))).toContain('DTEND:20261216T190000');
  });
});

describe('préférence : heure du rappel', () => {
  const memoire = (v) => ({ getItem: () => (v === undefined ? null : JSON.stringify(v)) });
  it('18:00 par défaut', () => {
    expect(lirePrefs(memoire(undefined)).heureRappel).toBe('18:00');
    expect(lirePrefs(memoire({ theme: 'sombre' })).heureRappel).toBe('18:00');
  });
  it('gardée si valide, sinon remise par défaut', () => {
    expect(lirePrefs(memoire({ heureRappel: '07:30' })).heureRappel).toBe('07:30');
    expect(lirePrefs(memoire({ heureRappel: '25:00' })).heureRappel).toBe('18:00');
  });
});
