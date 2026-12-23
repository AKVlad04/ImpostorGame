// Jucătorii: identitate stabilă, nume, ordine, prezență. Fără DOM; fiecare funcție întoarce o listă nouă.
import { MAX_NAME, MAX_PLAYERS, MIN_PLAYERS, MODES } from './config.js';
import { PRE, enc, random } from './characters/catalog.js';

export const present = players => players.filter(p => p.present);
export const count = n => n === 1 ? '1 jucător' : n + (n >= 20 ? ' de' : '') + ' jucători';
const amount = (n, one, many) => n === 1 ? one : n + (n === 0 || n % 100 > 0 && n % 100 < 20 ? '' : ' de') + ' ' + many;
export const wordCount = n => amount(n, 'un cuvânt', 'cuvinte'), pairCountText = n => n ? amount(n, 'o pereche', 'perechi') : 'fără perechi';
export const minPlayers = mode => MODES[mode]?.min || MIN_PLAYERS;
// Ce lipsește până la o rundă în modul ales, sau '' dacă sunt destui.
export const missing = (players, mode) => { const min = minPlayers(mode), k = min - present(players).length; return k <= 0 ? '' : (min > MIN_PLAYERS ? `„${MODES[mode].name}” se joacă de la ${min}. ` : '') + (k === 1 ? 'Mai trebuie un jucător.' : `Mai trebuie ${k} jucători.`); };

// Sedila devine virgulă, spațiile se comprimă, caracterele invizibile dispar (altfel un nume „gol” ar trece drept nume).
export const clean = v => v.normalize('NFC').replace(/[\u0000-\u0008\u200b\u200e\u200f\u2060\ufeff\u202a-\u202e]/g, '').replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț').replace(/\s+/g, ' ').trim();
const lower = t => t.toLocaleLowerCase('ro'), bare = t => lower(t).normalize('NFD').replace(/\p{M}/gu, '');
// { error } oprește salvarea; { warn } o lasă, dar spune că două nume seamănă (Ștefan / Stefan).
export function checkName(players, name, id) {
  if (!name) return { error: 'Scrie un nume.' };
  if ([...name].length > MAX_NAME) return { error: `Cel mult ${MAX_NAME} de caractere.` };
  const others = players.filter(p => p.id !== id), like = others.find(p => bare(p.name) === bare(name));
  if (others.some(p => lower(p.name) === lower(name))) return { error: `Există deja „${name}”. Adaugă o inițială.` };
  return like ? { warn: `Atenție, seamănă cu „${like.name}”.` } : {};
}

const freeCharacter = players => { const used = new Set(players.map(p => enc(p.character))); return { ...(PRE.find(c => !used.has(enc(c))) || random()) }; };
// seat se dă o singură dată și nu se refolosește: din el vin id-ul, podiumul și culoarea, niciodată din rol sau din ordine.
export const newPlayer = (players, name, seat) => ({ id: 'p' + (seat + 1), name, character: freeCharacter(players), seat, present: true });
export const isFull = players => players.length >= MAX_PLAYERS;
export const change = (players, id, patch) => players.map(p => p.id === id ? { ...p, ...patch } : p);
export function move(players, id, by) {
  const i = players.findIndex(p => p.id === id), j = i + by; if (i < 0 || j < 0 || j >= players.length) return players;
  const l = [...players]; [l[i], l[j]] = [l[j], l[i]]; return l;
}

const SHAPES = ['arc', 'cerc', 'frunza', 'casa', 'patrat'], COLOR = [0, 2, 3, 1];
// Panoul și soclul de pe ecranul de start, ca 'formă:culoare'. accents = cele patru accente ale paletei.
export const podium = (seat, accents) => `${SHAPES[(seat * 2 + (seat >> 2)) % 5]}:${accents[COLOR[seat % 4]]}`;
