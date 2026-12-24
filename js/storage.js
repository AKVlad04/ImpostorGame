// Salvarea pe telefon. Două înregistrări în localStorage, fără DOM; formatul e descris în documentația M4.4.2A, SAVE_MIGRATION.
//   <prefix>.date        gașca, setările, categoriile grupului, istoricul cuvintelor: id-uri pentru cele ale jocului, poziția în listă pentru cele ale grupului. Niciodată roluri, textul cuvântului rundei sau scoruri.
//   <prefix>.seara       scorul serii și runda în curs, cu termen. Într-o singură scriere, ca punctele să nu se adune de două ori.
//   <prefix>.statistici numai contoarele permanente ale jucătorilor (stats.js). Se scrie prima: după o închidere între scrieri, id-ul rundei oprește dublarea.
//   <prefix>.date.copie  ultima salvare care nu s-a putut citi întreagă
import { CALM, DEFAULT_CATEGORIES, HELPS, MAX_NAME, MAX_PLAYERS, MAX_RATE, MODES, OFTEN, TIMERS, TWIST_RATES } from './config.js';
import { dec, enc, fix } from './characters/catalog.js';
import { clean } from './players.js';
import { wordKey } from './history.js';
import { isRound } from './round.js';
import { STATS_VERSION, cleanStats, emptyStats } from './stats.js';
import { categoryIds } from './rules.js';

export const VERSION = 6, TONIGHT = 2;
export const ROUND_TTL = 2 * 36e5;
const HOUR = 36e5, SCORE_TTL = 12 * HOUR; // runda: de la ultima schimbare; scorul: de la ultima rundă terminată
const FLAGS = ['chaos', 'surprises', 'twists', 'know', 'retry', 'secret', 'named', 'score', 'tap', 'm18'];
// De la versiunea n la n + 1. Versiunea 1 (contractul din M4.1) nu avea nextSeat, custom, history și restul setărilor; citirea le completează.
// Versiunea 2 avea „Rotație blândă”, acum eliminată, și lăsa pornite două opțiuni care nu făceau nimic; citirea ignoră prima, iar celelalte pornesc oprite.
const UPGRADE = { 1: d => ({ ...d, v: 2 }), 2: d => ({ ...d, v: 3, ...(isObject(d.settings) ? { settings: { ...d.settings, chaos: false, surprises: false } } : {}) }), 3: to4, 4: d => ({ ...d, v: 5 }), 5: to6 }; // 5: istoricul perechilor; lipsa lui înseamnă că nu s-a jucat niciuna
// Versiunea 3 ținea în clar ultimul cuvânt și avea jocurile de societate în „Jocuri video”: istoricul lor se mută, iar cine avea bifate jocurile video le păstrează pe amândouă.
const GAMES = ['w0549', 'w0550', 'w0551', 'w0552', 'w0553', 'w0554', 'w0555', 'w0556'];
function to4(d) {
  const h = isObject(d.history) ? d.history : {}, played = strings(h.gaming), s = isObject(d.settings) ? d.settings : {}, chosen = list(s.categories);
  return { ...d, v: 4, last: d.last?.cat, ...(played.length ? { history: { ...h, gaming: played.filter(k => !GAMES.includes(k)), societate: played.filter(k => GAMES.includes(k)) } } : {}), ...(chosen.includes('gaming') ? { settings: { ...s, categories: [...chosen, 'societate'] } } : {}) };
}

// Versiunea 5 avea „Dragoste și întâlniri” (16+) și „Fără perdea” (18+), împărțite acum în opt categorii, toate 18+. Unde a ajuns fiecare cuvânt, după numărul din id: istoricul îl urmează.
// Filtrul 18+ rămâne cum era: cine avea pornit numai 16+ nu vede nimic nou până nu-l pornește. Cine alesese „Fără perdea” le are bifate pe toate opt; „Dragoste”, numai cu 18+ pornit, pe cele mai apropiate; dacă nu mai rămâne nimic ales, revin cele implicite.
const MOVED = {
  pat: '844 852 853 867 1670 1671 1672 1675 1688 876 877 1693 1697 1698 1699 1710 1711 1712 1713 1714', sexshop: '872 873 874 1689 1690 1691 1712 1715 1716', inhibitii: '871 872 873 880 881 882 883 1689 1696 1697 1699 1700 1704 1705 1714 1717', pahare: '1680 869 1702 1705 1706 1707 1717 1718 1719 1720 1725 1727',
  toxice: '834 835 836 840 841 842 843 845 846 847 848 849 850 851 855 858 860 863 865 866 867 868 1667 1668 1674 1676 1681 1682 1687 1688 1708 1709 1721 1722 1723 1724', rusine: '830 831 855 862 1677 1680 1682 1683 879 884 1692 1694',
  tinder: '830 832 833 837 838 839 854 856 857 858 859 861 863 1665 1666 1667 1669 1673 1678 1679 1684 1685 1686 869 870 875 878 1695 1703 1726', limbaj: '864 1701',
};
function to6(d) {
  const old = ['dragoste', 'perdea'], ids = Object.fromEntries(Object.entries(MOVED).map(([c, l]) => [c, l.split(' ').map(n => 'w' + n.padStart(4, '0'))])), s = isObject(d.settings) ? d.settings : {}, chosen = list(s.categories);
  const move = log => { if (!isObject(log)) return log; const { dragoste, perdea, ...rest } = log, played = [...strings(dragoste), ...strings(perdea)]; for (const c in ids) { const l = played.filter(k => ids[c].includes(k)); if (l.length) rest[c] = l; } return rest; };
  const last = old.includes(d.last) ? strings(d.history?.[d.last]).at(-1) : null, kept = chosen.filter(c => !old.includes(c)), add = chosen.includes('perdea') ? Object.keys(MOVED) : s.m18 === true && chosen.includes('dragoste') ? ['toxice', 'tinder'] : [];
  return { ...d, v: 6, history: move(d.history), recent: move(d.recent), ...(old.includes(d.last) ? { last: Object.keys(ids).find(c => ids[c].includes(last)) ?? null } : {}), ...(chosen.some(c => old.includes(c)) ? { settings: { ...s, categories: kept.length || add.length ? [...kept, ...add] : undefined } } : {}) };
}

const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x), list = x => Array.isArray(x) ? x : [], strings = x => list(x).filter(t => typeof t === 'string');
const version = text => Number(/^\s*\{\s*"v"\s*:\s*(\d+)/.exec(text ?? '')?.[1] ?? 0); // fără să citească restul
const flat = id => typeof id === 'string' && /^[\w-]{1,40}$/.test(id) && id !== '__proto__';

// phone = telefonul cere mișcare redusă. reduced se scrie numai dacă jucătorii au ales altceva; altfel urmează telefonul.
export const serialize = ({ players, nextSeat, nextCat, settings: s, custom, history, recent, pairs, twists, last }, phone = false) => JSON.stringify({
  v: VERSION, nextSeat, nextCat,
  players: players.map(p => ({ id: p.id, name: p.name, seat: p.seat, present: p.present, character: enc(p.character), ...(p.original ? { original: enc(p.original) } : {}) })),
  settings: { mode: s.mode, help: s.help, categories: s.categories, impostors: s.impostors, timer: s.timer, often: s.often, rate: s.rate, twistRate: s.twistRate, sound: s.sound, volume: s.volume, ...Object.fromEntries(FLAGS.map(k => [k, s[k]])), ...(!!s.reduced === phone ? {} : { reduced: !!s.reduced }) },
  custom: custom.map(c => ({ id: c.id, name: c.name, words: c.words })), history: places(history, custom), recent: places(recent, custom), pairs, twists, last,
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
    impostors: Number.isInteger(s.impostors) && s.impostors > 0 ? Math.min(5, s.impostors) : 0, timer: TIMERS.includes(s.timer) ? s.timer : 0, often: Object.hasOwn(OFTEN, s.often) ? s.often : 'normale', rate: Number.isInteger(s.rate) && s.rate > 0 && s.rate <= MAX_RATE ? s.rate : 15, twistRate: Number.isInteger(s.twistRate) && s.twistRate >= TWIST_RATES[0] && s.twistRate <= TWIST_RATES[1] ? s.twistRate : 15, sound: s.sound !== false, volume: Number.isInteger(s.volume) && s.volume >= 0 && s.volume <= 100 ? s.volume : 40, ...Object.fromEntries(FLAGS.map(k => [k, s[k] === true])), reduced: typeof s.reduced === 'boolean' ? s.reduced : null };
  // Până la versiunea 3 cuvintele grupului erau scrise ca text; pozițiile se citesc din lista salvată, înainte de curățare.
  const read = log => Object.fromEntries(Object.entries(isObject(log) ? log : {}).filter(([id]) => flat(id) && (own.has(id) || !/^u\d+$/.test(id))).map(([id, l]) => { const words = own.has(id) ? list(d.custom).find(c => c?.id === id).words : []; return [id, strings(list(l).map(k => Number.isInteger(k) ? typeof words[k] === 'string' ? wordKey(words[k]) : null : k))]; }));
  const used = [...list(d.custom).map(c => c?.id), ...Object.keys(isObject(d.history) ? d.history : {}), ...chosen].map(id => /^u\d{1,9}$/.test(id) ? +id.slice(1) + 1 : 1), nextCat = Math.max(Number.isSafeInteger(d.nextCat) ? d.nextCat : 1, ...used);
  return { data: { players, nextSeat, nextCat, settings, custom, history: read(d.history), recent: read(d.recent), pairs: { done: strings(d.pairs?.done), log: strings(d.pairs?.log) }, twists: { done: strings(d.twists?.done), rest: d.twists?.rest === true }, last: flat(d.last) ? d.last : null }, status: newer ? 'nou' : ok ? '' : 'reparat' };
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
  const parts = s => [s.players, s.nextSeat, s.nextCat, s.settings, s.custom, s.history, s.recent, s.pairs, s.twists, s.last], changed = s => parts(s).some((x, i) => x !== kept[i]);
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
