// Salvarea pe telefon. Două înregistrări în localStorage, fără DOM; formatul e descris în documentația M4.4.2A, SAVE_MIGRATION.
//   <prefix>.date        gașca, setările, categoriile grupului, istoricul cuvintelor: id-uri pentru cele ale jocului, poziția în listă pentru cele ale grupului. Niciodată roluri, textul cuvântului rundei sau scoruri.
//   <prefix>.seara       scorul serii și runda în curs, cu termen. Într-o singură scriere, ca punctele să nu se adune de două ori.
//   <prefix>.statistici numai contoarele permanente ale jucătorilor (stats.js). Se scrie prima: după o închidere între scrieri, id-ul rundei oprește dublarea.
//   <prefix>.date.copie  ultima salvare care nu s-a putut citi întreagă
import { CALM, DEFAULT_CATEGORIES, HELPS, MAX_NAME, MAX_PLAYERS, MAX_RATE, MODES, OFTEN, TIMERS } from './config.js';
import { dec, enc, fix } from './characters/catalog.js';
import { clean } from './players.js';
import { wordKey } from './history.js';
import { isRound } from './round.js';
import { STATS_VERSION, cleanStats, emptyStats } from './stats.js';
import { categoryIds } from './rules.js';

export const VERSION = 5, TONIGHT = 2;
export const ROUND_TTL = 2 * 36e5;
const HOUR = 36e5, SCORE_TTL = 12 * HOUR; // runda: de la ultima schimbare; scorul: de la ultima rundă terminată
const FLAGS = ['chaos', 'surprises', 'know', 'retry', 'secret', 'named', 'score', 'tap', 'm16', 'm18'];
// De la versiunea n la n + 1. Versiunea 1 (contractul din M4.1) nu avea nextSeat, custom, history și restul setărilor; citirea le completează.
// Versiunea 2 avea „Rotație blândă”, acum eliminată, și lăsa pornite două opțiuni care nu făceau nimic; citirea ignoră prima, iar celelalte pornesc oprite.
const UPGRADE = { 1: d => ({ ...d, v: 2 }), 2: d => ({ ...d, v: 3, ...(isObject(d.settings) ? { settings: { ...d.settings, chaos: false, surprises: false } } : {}) }), 3: to4, 4: d => ({ ...d, v: 5 }) }; // 5: istoricul perechilor; lipsa lui înseamnă că nu s-a jucat niciuna
// Versiunea 3 ținea în clar ultimul cuvânt și avea jocurile de societate în „Jocuri video”: istoricul lor se mută, iar cine avea bifate jocurile video le păstrează pe amândouă.
const GAMES = ['w0549', 'w0550', 'w0551', 'w0552', 'w0553', 'w0554', 'w0555', 'w0556'];
function to4(d) {
  const h = isObject(d.history) ? d.history : {}, played = strings(h.gaming), s = isObject(d.settings) ? d.settings : {}, chosen = list(s.categories);
  return { ...d, v: 4, last: d.last?.cat, ...(played.length ? { history: { ...h, gaming: played.filter(k => !GAMES.includes(k)), societate: played.filter(k => GAMES.includes(k)) } } : {}), ...(chosen.includes('gaming') ? { settings: { ...s, categories: [...chosen, 'societate'] } } : {}) };
}

const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x), list = x => Array.isArray(x) ? x : [], strings = x => list(x).filter(t => typeof t === 'string');
const version = text => Number(/^\s*\{\s*"v"\s*:\s*(\d+)/.exec(text ?? '')?.[1] ?? 0); // fără să citească restul
const flat = id => typeof id === 'string' && /^[\w-]{1,40}$/.test(id) && id !== '__proto__';

// phone = telefonul cere mișcare redusă. reduced se scrie numai dacă jucătorii au ales altceva; altfel urmează telefonul.
export const serialize = ({ players, nextSeat, nextCat, settings: s, custom, history, recent, pairs, last }, phone = false) => JSON.stringify({
  v: VERSION, nextSeat, nextCat,
  players: players.map(p => ({ id: p.id, name: p.name, seat: p.seat, present: p.present, character: enc(p.character), ...(p.original ? { original: enc(p.original) } : {}) })),
  settings: { mode: s.mode, help: s.help, categories: s.categories, impostors: s.impostors, timer: s.timer, often: s.often, rate: s.rate, ...Object.fromEntries(FLAGS.map(k => [k, s[k]])), ...(!!s.reduced === phone ? {} : { reduced: !!s.reduced }) },
  custom: custom.map(c => ({ id: c.id, name: c.name, words: c.words })), history: places(history, custom), recent: places(recent, custom), pairs, last,
});
// Cuvintele grupului se scriu ca poziții în categoria lor: textul rămâne numai în definiția ei.
const places = (log, custom) => Object.fromEntries(Object.entries(log).map(([id, l]) => { const keys = custom.find(c => c.id === id)?.words.map(wordKey); return [id, keys ? l.map(k => keys.indexOf(k)).filter(i => i >= 0) : l]; }));

// Întoarce { data, status }: '' = tot, 'reparat' = o parte, 'nou' = scrisă de o versiune mai nouă, 'stricat' = nimic de citit.
export function parse(text) {
  let d; try { d = JSON.parse(text); } catch { return { data: null, status: 'stricat' }; }
  if (!isObject(d)) return { data: null, status: 'stricat' };
  while (Object.hasOwn(UPGRADE, d.v)) d = UPGRADE[d.v](d);
  const newer = Number.isInteger(d.v) && d.v > VERSION; let ok = d.v === VERSION && Array.isArray(d.players) && isObject(d.settings); if (!ok && !Array.isArray(d.players) && !isObject(d.settings) && !Array.isArray(d.custom)) return { data: null, status: newer ? 'nou' : 'stricat' };
  const bad = () => { ok = false; }, look = code => { const c = fix(dec(code)).ch; if (enc(c) !== code) bad(); return c; };

  const ids = new Set(), seats = new Set(), players = [], late = [];
  for (const p of list(d.players)) {
    const name = typeof p?.name === 'string' ? [...clean(p.name)].slice(0, MAX_NAME).join('').trim() : ''; if (name !== p?.name) bad(); if (!name || players.length >= MAX_PLAYERS) { bad(); continue; }
    const q = { id: p.id, name, character: look(p.character), seat: p.seat, present: p.present !== false }; if (p.original) q.original = look(p.original);
    if (flat(p.id) && Number.isSafeInteger(p.seat) && p.seat >= 0 && !ids.has(p.id) && !seats.has(p.seat)) { ids.add(p.id); seats.add(p.seat); } else { bad(); late.push(q); }
    players.push(q);
  }
  let nextSeat = Math.max(Number.isSafeInteger(d.nextSeat) ? d.nextSeat : 0, 0, ...[...seats].map(s => s + 1));
  for (const q of late) { while (ids.has('p' + (nextSeat + 1))) nextSeat++; q.seat = nextSeat++; q.id = 'p' + (q.seat + 1); ids.add(q.id); } // identitate dublă sau lipsă: omul rămâne, cu un loc nou

  const own = new Set(), custom = [];
  for (const c of list(d.custom)) { const name = typeof c?.name === 'string' ? clean(c.name) : '', words = strings(c?.words).map(clean).filter(Boolean); if (!name || !words.length || !flat(c.id) || !/^u\d+$/.test(c.id) || own.has(c.id)) { bad(); continue; } own.add(c.id); custom.push({ id: c.id, name, own: true, words }); }

  const s = isObject(d.settings) ? d.settings : {}, chosen = strings(s.categories), known = categoryIds(custom), categories = [...new Set(chosen)].filter(id => known.includes(id));
  const settings = { mode: Object.hasOwn(MODES, s.mode) ? s.mode : 'clasic', help: Object.hasOwn(HELPS, s.help) ? s.help : 'categoria', categories: categories.length || (Array.isArray(s.categories) && !chosen.length) ? categories : [...DEFAULT_CATEGORIES], // nicio categorie rămasă după o actualizare: cele implicite
    impostors: Number.isInteger(s.impostors) && s.impostors > 0 ? Math.min(5, s.impostors) : 0, timer: TIMERS.includes(s.timer) ? s.timer : 0, often: Object.hasOwn(OFTEN, s.often) ? s.often : 'normale', rate: Number.isInteger(s.rate) && s.rate > 0 && s.rate <= MAX_RATE ? s.rate : 15, ...Object.fromEntries(FLAGS.map(k => [k, s[k] === true])), reduced: typeof s.reduced === 'boolean' ? s.reduced : null };
  // Până la versiunea 3 cuvintele grupului erau scrise ca text; pozițiile se citesc din lista salvată, înainte de curățare.
  const read = log => Object.fromEntries(Object.entries(isObject(log) ? log : {}).filter(([id]) => flat(id) && (own.has(id) || !/^u\d+$/.test(id))).map(([id, l]) => { const words = own.has(id) ? list(d.custom).find(c => c?.id === id).words : []; return [id, strings(list(l).map(k => Number.isInteger(k) ? typeof words[k] === 'string' ? wordKey(words[k]) : null : k))]; }));
  const used = [...list(d.custom).map(c => c?.id), ...Object.keys(isObject(d.history) ? d.history : {}), ...chosen].map(id => /^u\d{1,9}$/.test(id) ? +id.slice(1) + 1 : 1), nextCat = Math.max(Number.isSafeInteger(d.nextCat) ? d.nextCat : 1, ...used);
  return { data: { players, nextSeat, nextCat, settings, custom, history: read(d.history), recent: read(d.recent), pairs: { done: strings(d.pairs?.done), log: strings(d.pairs?.log) }, last: flat(d.last) ? d.last : null }, status: newer ? 'nou' : ok ? '' : 'reparat' };
}

// Punctele care mai contează acum. scoredAt = ora ultimei runde terminate.
export const freshScores = ({ scores, scoredAt }, now) => Math.abs(now - scoredAt) < SCORE_TTL ? scores : {};

function readStats(text) {
  if (text === null) return { stats: emptyStats() };
  if (version(text) > STATS_VERSION) return { stats: emptyStats(), newer: true };
  try { const d = JSON.parse(text); if (isObject(d?.players)) return { stats: cleanStats(d) }; } catch { /* mai jos */ }
  return { stats: emptyStats(), broken: true };
}

const EMPTY = { scores: {}, scoredAt: 0, starters: [], targets: [], lastMode: '', calm: CALM, lastScored: '', round: null };
// Scorul, cine a început și runda din seara asta. Forma rundei s-a schimbat la versiunea 2: dintr-o seară mai veche rămâne scorul. Runda se întoarce numai dacă e întreagă, neterminată, nepunctată, recentă și jucătorii ei mai există.
export function parseTonight(text, players, now) {
  let d; try { d = JSON.parse(text); } catch { return EMPTY; }
  const age = isObject(d) && Number.isInteger(d.v) && typeof d.at === 'number' ? Math.abs(now - d.at) : Infinity, ids = players.map(p => p.id), scoredAt = Number.isFinite(d?.scoredAt) ? d.scoredAt : d?.at; // fără scoredAt: scrisă înainte să existe
  const scores = age < Infinity && isObject(d.scores) ? Object.fromEntries(Object.entries(freshScores({ scores: d.scores, scoredAt }, now)).filter(([id, n]) => ids.includes(id) && Number.isSafeInteger(n) && n > 0)) : {};
  const recent = age < SCORE_TTL, lastScored = recent && typeof d.lastScored === 'string' ? d.lastScored : '';
  return { scores, scoredAt: Object.keys(scores).length ? scoredAt : 0, starters: recent ? strings(d.starters).slice(0, 3) : [], targets: recent ? strings(d.targets).slice(0, 2) : [], lastMode: recent && typeof d.lastMode === 'string' ? d.lastMode : '', calm: recent && [0, 1, 2].includes(d.calm) ? d.calm : CALM, lastScored, round: age < ROUND_TTL && d.v === TONIGHT && isRound(d.round, ids) && d.round.id !== lastScored ? d.round : null };
}

// open = () => localStorage: chiar și numele lui poate arunca o eroare când telefonul refuză. status: '' = salvat, 'plin' = nu a încăput, 'refuzat', 'nou'.
export function createStorage(open, prefix = 'impostor') {
  const DATE = prefix + '.date', COPY = DATE + '.copie', TONIGHT_KEY = prefix + '.seara', STATS = prefix + '.statistici';
  let phone = false, locked = '', rescue = null, kept = [], evening = null, old = false, keptStats = null, brokenStats = null;
  const parts = s => [s.players, s.nextSeat, s.nextCat, s.settings, s.custom, s.history, s.recent, s.pairs, s.last], changed = s => parts(s).some((x, i) => x !== kept[i]);
  const tonight = ({ scores, scoredAt, starters, targets, lastMode, calm, lastScored, round }) => round && !round.outcome || Object.keys(scores).length || starters.length ? JSON.stringify({ scores, scoredAt, starters, targets, lastMode, calm, lastScored, round: round && !round.outcome ? round : null }) : '';
  const newer = (date, night, stats) => version(date) > VERSION || version(night) > TONIGHT || version(stats) > STATS_VERSION;
  return {
    // Numai citește. Întoarce { data, tonight, status }; data lipsește la prima pornire.
    load(reducedPhone = false, players = [], now = Date.now()) { // players = gașca de pornire, dacă nu e nimic salvat
      phone = reducedPhone; let text, night, counters; try { const b = open(); text = b.getItem(DATE); night = b.getItem(TONIGHT_KEY); counters = b.getItem(STATS); } catch { locked = 'refuzat'; return { status: locked }; } // fără citire nu se scrie nimic: ar putea fi ceva salvat acolo
      let { data, status } = text === null ? { data: null, status: '' } : parse(text); const read = readStats(counters); brokenStats = read.broken ? counters : null;
      if (status === 'nou' || newer(text, night, counters)) locked = status = 'nou'; else if (status) rescue = text; old = !!data && version(text) < VERSION;
      evening = night === null ? null : night.replace(/^\{"v":\d+,"at":\d+,/, '{'); return { data, status, stats: read.stats, tonight: night === null ? null : parseTonight(night, data ? data.players : players, now) };
    },
    // Starea de la care se numără schimbările: ce s-a citit nu se scrie la loc.
    start(state) { kept = old ? [] : parts(state); keptStats = state.stats; }, // un format vechi se aduce la zi imediat: până la versiunea 3 conținea ultimul cuvânt
    // Se cheamă după orice schimbare; scrie numai dacă s-a schimbat ceva de salvat. Un setItem fie scrie tot, fie lasă ce era.
    save(state, now = Date.now()) {
      if (locked) return locked;
      try {
        const b = open(), t = tonight(state), date = changed(state), night = t !== (evening ?? ''), counters = state.stats !== keptStats && !!(state.stats.last || Object.keys(state.stats.players).length); if (!date && !night && !counters) return '';
        if (newer(b.getItem(DATE), b.getItem(TONIGHT_KEY), b.getItem(STATS))) return locked = 'nou'; // între timp a scris o versiune mai nouă, din altă filă
        if (counters) { if (brokenStats !== null) { try { b.setItem(STATS + '.copie', brokenStats); } catch { /* copia e un bonus */ } brokenStats = null; } b.setItem(STATS, JSON.stringify(state.stats)); keptStats = state.stats; } // shortcut: două file deschise își pot suprascrie contoarele, ca și gașca
        if (date) { if (rescue !== null) { try { b.setItem(COPY, rescue); } catch { /* copia e un bonus */ } rescue = null; } b.setItem(DATE, serialize(state, phone)); kept = parts(state); }
        if (night) { if (t) b.setItem(TONIGHT_KEY, `{"v":${TONIGHT},"at":${now},${t.slice(1)}`); else b.removeItem(TONIGHT_KEY); evening = t || null; }
        return '';
      } catch (e) { return e?.name === 'SecurityError' || e instanceof TypeError ? 'refuzat' : 'plin'; }
    },
    // Șterge numai cheile jocului. next = starea goală care urmează și care nu trebuie scrisă.
    clear(next) { try { const b = open(); for (const k of [DATE, COPY, TONIGHT_KEY, STATS, STATS + '.copie']) b.removeItem(k); } catch { return false; } locked = ''; rescue = evening = brokenStats = null; kept = parts(next); keptStats = next.stats; return true; },
  };
}
