// Statisticile: numai contoare pe jucător, fără roluri, cuvinte sau buletine. Pur, fără DOM.
import { isSpecial } from './round.js';
import { hit, winners } from './teams.js';

export const STATS_VERSION = 1, MIN_RATE = 10; // sub atâtea participări nu se arată procente
// right/wrong = acuzat pe drept/nedrept; dImp/dCiv = runde cu învingător; guess = câștigate la ultima șansă; vr = runde cu vot nominal; told = impostori găsiți pe care masa i-a ratat
// „Două tabere”, separat de civil și impostor: tab = runde, wTab = victorii, dTab = cu tabără câștigătoare, hTab/vTab = tabăra nimerită întreagă, din rundele în care alegerile se arată
const KEYS = ['rounds', 'special', 'imp', 'wImp', 'dImp', 'civ', 'wCiv', 'dCiv', 'right', 'wrong', 'escaped', 'guess', 'streak', 'best', 'started', 'target', 'votes', 'vr', 'hits', 'told', 'none', 'tab', 'wTab', 'dTab', 'hTab', 'vTab'];
const MODES = ['clasic', 'diferit', 'unul', 'tabere'];
export const emptyStats = () => ({ v: STATS_VERSION, last: '', players: {} });
export const blank = () => ({ ...Object.fromEntries(KEYS.map(k => [k, 0])), modes: {} }); // modes: { mod: [runde, victorii, cu învingător] }

// r = runda terminată, cu buletinele încă în ea. Aceeași rundă (după id) nu se numără de două ori.
export function record(stats, r) {
  if (!r.outcome || stats.last === r.id) return stats;
  const players = { ...stats.players }, named = new Set([...(r.first || []), ...(r.accused || [])]);
  for (const id of r.order) {
    const p = { ...blank(), ...players[id] }, imp = r.imps.includes(id), mode = [...(p.modes[r.mode] || [0, 0, 0])];
    p.rounds++; mode[0]++; if (isSpecial(r)) p.special++; if (r.starter === id) p.started++; if (r.target === id) p.target++;
    if (r.mode === 'tabere') {
      p.tab++; if (r.named) { p.vTab++; if (hit(r, id)) p.hTab++; }
      if (r.outcome !== 'remiza') { p.dTab++; mode[2]++; if (winners(r).includes(id)) { p.wTab++; mode[1]++; p.best = Math.max(p.best, ++p.streak); } else p.streak = 0; }
    } else if (r.kind === 'normal') { // la „Toți” și „Nimeni” nu există rol de comparat
      p[imp ? 'imp' : 'civ']++;
      if (r.outcome !== 'sarit') {
        p[imp ? 'dImp' : 'dCiv']++; mode[2]++;
        if (r.outcome === 'prins' ? !imp : imp) { p[imp ? 'wImp' : 'wCiv']++; mode[1]++; p.best = Math.max(p.best, ++p.streak); }
        else p.streak = 0;
        if (named.has(id)) p[imp ? 'right' : 'wrong']++;
        else if (imp) p.escaped++;
        if (imp && r.outcome === 'ghicit') p.guess++;
      }
      // Numai dacă voturile se arată: la vot anonim nu se ține nimic despre alegerile cuiva. Primul tur, nu revotul.
      const b = r.named ? r.vote?.cast[id] : null;
      if (b && !b.length) p.none++;
      else if (b) {
        const names = b.filter(x => r.order.includes(x)), right = names.filter(x => r.imps.includes(x));
        if (!imp && names.length) // un impostor nu e detectiv: voturile lui nu intră în precizie
          { p.vr++; p.votes += names.length; p.hits += right.length; p.told += right.filter(x => !named.has(x)).length; }
      }
    }
    p.modes = { ...p.modes, [r.mode]: mode }; players[id] = p;
  }
  return { ...stats, last: r.id, players };
}

// Ce s-a citit de pe telefon, curățat: numai numere întregi pozitive, pentru id-uri de jucător.
export function cleanStats(d) {
  const int = n => Number.isSafeInteger(n) && n > 0 ? n : 0, obj = x => x && typeof x === 'object' ? x : {};
  const players = Object.fromEntries(Object.entries(obj(d?.players)).filter(([id]) => /^p\d{1,9}$/.test(id)).map(([id, p]) => [id, {
    ...Object.fromEntries(KEYS.map(k => [k, int(obj(p)[k])])),
    modes: Object.fromEntries(MODES.filter(m => Array.isArray(obj(obj(p).modes)[m])).map(m => [m, [0, 1, 2].map(i => int(p.modes[m][i]))])),
  }]));
  return { v: STATS_VERSION, last: typeof d?.last === 'string' ? d.last : '', players };
}

// Clasamentele găștii. of(c) = [valoarea de ordonat, numărătorul, numitorul], sau null dacă nu intră.
const rate = (w, d, part = d) => part >= MIN_RATE ? [w / d, w, d] : null, most = n => n ? [n, n] : null;
export const wins = c => c.wImp + c.wCiv + c.wTab, decided = c => c.dImp + c.dCiv + c.dTab;
export const BOARDS = [
  { title: 'Cele mai multe victorii', of: c => most(wins(c)), one: 'victorie', many: 'victorii' },
  { title: 'Cel mai bun impostor', of: c => rate(c.wImp, c.dImp), need: 'runde de impostor cu învingător' },
  { title: 'Cel mai bun civil', of: c => rate(c.wCiv, c.dCiv), need: 'runde de civil cu învingător' },
  { title: 'Cel mai bun detectiv', of: c => c.votes ? rate(c.hits, c.votes, c.vr) : null, need: 'runde de civil cu vot nominal' },
  { title: 'Acuzat pe nedrept cel mai des', of: c => most(c.wrong), one: 'dată', many: 'ori' },
  { title: 'Cea mai lungă serie de victorii', of: c => most(c.best), one: 'victorie', many: 'victorii' },
];
// Primii trei; la egalitate, același loc (și mai multe runde jucate trec în față numai la procente).
export function board(b, players, stats) {
  const l = players.map(p => ({ p, x: stats.players[p.id] && b.of(stats.players[p.id]) })).filter(e => e.x && e.x[0] > 0).sort((a, z) => z.x[0] - a.x[0] || (z.x[2] || 0) - (a.x[2] || 0));
  return l.map(e => ({ ...e, place: l.findIndex(o => o.x[0] === e.x[0]) + 1 })).filter(e => e.place <= 3).slice(0, 5);
}
