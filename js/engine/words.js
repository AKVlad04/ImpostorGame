// Alegerea categoriei și a cuvântului. Istoricul e pe categorii: id-uri pentru cuvintele jocului, textul normalizat pentru cele ale grupului.
import { CATEGORIES } from '../config.js';
import { forget, wordKey } from '../history.js';
import { chosenCategories } from '../rules.js';

const CAP = 20, AGAIN = .25; // ponderea maximă a unei categorii; cea de runda trecută iese mai rar
export const guard = n => n > 1 ? Math.max(1, n >> 2) : 0; // la câte ieșiri distanță, cel puțin, revine un cuvânt după reluare: un sfert din categorie, ca să rămână mereu de ales

const ready = new WeakMap(); // cuvintele jocului, pregătite o singură dată pe categorii
const game = content => { if (!ready.has(content)) { const all = content.map(w => ({ c: w.c, key: w.id, text: w.t, same: wordKey(w.t), hints: w.h, split: w.dv?.length === 2 ? w.dv : [] })); ready.set(content, Object.fromEntries(CATEGORIES.map(c => [c.id, all.filter(w => w.c.includes(c.id))]))); } return ready.get(content); };
const pool = (c, content) => ({ id: c.id, name: c.name, words: c.own ? c.words.map(t => ({ key: wordKey(t), text: t, same: wordKey(t), hints: [], split: [] })) : game(content)[c.id] });
// Categoriile alese și permise de filtre, cu cuvintele lor; cele goale lipsesc.
export const pools = (state, content) => chosenCategories(state).map(c => pool(c, content)).filter(p => p.words.length);

// Textul cuvântului de runda trecută din Clasic: ultimul bifat în categoria ei. Nu se ține separat, ca salvarea să nu-l numească încă o dată.
export function lastWord({ last, history, custom }, content) {
  const c = [...custom, ...CATEGORIES].find(x => x.id === last), key = history[last]?.at(-1); return c && key !== undefined ? pool(c, content).words.find(w => w.key === key)?.same : undefined;
}
// Ce poate ieși acum dintr-o categorie. history = consumate în ciclul curent; recent = coada ciclului trecut, evitată numai la începutul celui nou, câte unul mai puțin la fiecare cuvânt.
// avoid = textele de runda trecută (două după „Cuvânt diferit”), evitate oriunde ar fi. late = au rămas nejucate numai cuvinte de evitat. again = categoria s-a terminat și se reia de la zero, cu toate cuvintele.
function candidates({ id, words }, history, recent, avoid) {
  const played = history[id] || [], other = words.filter(w => !avoid.includes(w.same)), left = words.filter(w => !played.includes(w.key)), fresh = left.filter(w => other.includes(w)), far = (l, keys) => { const x = l.filter(w => !keys.includes(w.key)); return x.length ? x : l; };
  if (fresh.length) return { list: far(fresh, (recent[id] || []).slice(played.length)), history, recent };
  if (left.length && avoid.length > 1) return { list: left, history, recent, late: true }; // o rundă „Cuvânt diferit” nu are voie să reia ciclul Clasicului; după Clasic, repetarea la rând e mai rea
  const size = guard(words.length), tail = size ? played.filter(k => words.some(w => w.key === k)).slice(-size) : [];
  return { list: far(other, tail), history: forget(history, id), recent: { ...recent, [id]: tail }, again: true };
}
// Întoarce { pool, word, history, recent, ended } sau null. ended = tocmai a ieșit ultimul cuvânt nejucat din categorie.
export function choose(from, { history = {}, recent = {}, last = null }, rnd, avoid = []) {
  if (!from.length) return null;
  const all = from.map(p => ({ p, ...candidates(p, history, recent, avoid) })), open = all.filter(x => x.list.length && !x.late), late = all.filter(x => x.late), usable = open.length ? open : late.length ? late : all.map(x => ({ ...x, list: x.p.words })); // întâi altă categorie, apoi un cuvânt de evitat, dar nejucat; un singur cuvânt în toată selecția: se repetă
  const { p, list, again, late: _, ...log } = rnd.weighted(usable, x => Math.min(x.p.words.length, CAP) * (x.p.id === last ? AGAIN : 1)), word = rnd.pick(list);
  return { pool: p, word, ...log, ended: !again && p.words.every(w => w.key === word.key || (log.history[p.id] || []).includes(w.key)) };
}
// Bifează cuvântul în toate categoriile care îl conțin, alese sau nu, ale jocului sau ale grupului.
export function mark(history, same, custom, content) {
  const next = { ...history }, add = (cat, key) => { next[cat] = [...(next[cat] || []).filter(k => k !== key), key]; };
  for (const c of [...custom, ...CATEGORIES]) for (const w of pool(c, content).words) if (w.same === same) add(c.id, w.key);
  return next;
}
