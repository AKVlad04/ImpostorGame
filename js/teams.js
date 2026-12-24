// „Două tabere”: alegerile secrete, rezultatul și verificarea unei runde citite de pe telefon. Pur, fără DOM.
//
// Runda are sides [[id], [id]] (tabăra 0 are word, tabăra 1 are other), imps [] și k = cel mai mare număr de coechipieri posibil. Buletinele stau în r.vote.cast, ca la votul secret (vote.js).
// După ultima alegere: right [câți au nimerit din tabăra 0, din tabăra 1] și outcome '0' | '1' (tabăra câștigătoare) sau 'remiza'.
import { voter } from './vote.js';

// Câți coechipieri se pot alege la n jucători. La număr impar sunt două variante, ca nimeni să nu afle cât de mare e tabăra lui.
export const teamPicks = n => [...new Set([n >> 1, n - (n >> 1)])].map(x => x - 1);
export const sideOf = (r, id) => r.sides[0].includes(id) ? 0 : 1;
export const mates = (r, id) => r.sides[sideOf(r, id)].filter(x => x !== id);
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
export const hit = (r, id) => same(r.vote.cast[id], mates(r, id)); // toți ai lui și niciun adversar

const fits = (r, id, b) => Array.isArray(b) && teamPicks(r.order.length).includes(b.length) && new Set(b).size === b.length && b.every(x => x !== id && r.order.includes(x));
// Alegerea celui care e la rând; după ultima, și rezultatul.
export function pickTeam(r, ballot) {
  const id = voter(r); if (!id || r.outcome) throw Error('Alegerile s-au încheiat'); if (!fits(r, id, ballot)) throw Error('Alegere greșită');
  const n = { ...r, vote: { ...r.vote, cast: { ...r.vote.cast, [id]: [...ballot] } } }; if (voter(n)) return n;
  const right = n.sides.map(t => t.filter(x => hit(n, x)).length), [a, b] = n.sides.map(t => t.length), by = right[0] * b - right[1] * a; // fracții comparate exact, fără rotunjire
  return { ...n, right, outcome: by ? by > 0 ? '0' : '1' : 'remiza' };
}
export const winners = r => r.outcome === 'remiza' ? [] : r.sides[+r.outcome];
export const percent = (w, n) => (100 * w / n).toLocaleString('ro', { maximumFractionDigits: 2 }) + '%';

export function isTeamRound(r) {
  const [a, b] = Array.isArray(r.sides) && r.sides.length === 2 && r.sides.every(Array.isArray) ? r.sides : [[], []], n = r.order.length, text = x => typeof x === 'string' && x.length > 0;
  return n >= 4 && same([...a, ...b], r.order) && new Set([...a, ...b]).size === n && Math.abs(a.length - b.length) < 2 && r.kind === 'normal' && r.k === Math.max(...teamPicks(n)) && text(r.word) && text(r.other) && r.word !== r.other
    && (r.vote == null || !!r.vote.cast && typeof r.vote.cast === 'object' && r.vote.again === null && Object.entries(r.vote.cast).every(([id, l]) => r.order.includes(id) && fits(r, id, l)) && !!voter(r));
}
