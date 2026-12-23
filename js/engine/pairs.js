// Alegerea perechii pentru „Cuvânt diferit”. Istoricul ei e separat de cel al cuvintelor: pairs = { done: perechi jucate în ciclul curent, log: ultimele jucate, cea mai recentă la urmă }, numai id-uri.
import { wordKey } from '../history.js';
import { chosenCategories } from '../rules.js';
import { guard } from './words.js';

const LOG = 60; // cât trecut se ține minte; destul pentru un sfert din orice selecție de până la 240 de perechi
const ready = new WeakMap(); // perechile, pregătite o singură dată; categoriile unei perechi sunt cele comune celor două cuvinte
export const allPairs = (pairs, content) => { if (!ready.has(pairs)) { const by = new Map(content.map(w => [w.id, w])); ready.set(pairs, pairs.map(([id, a, b]) => ({ id, words: [by.get(a), by.get(b)] })).filter(p => p.words.every(Boolean)).map(p => ({ ...p, same: p.words.map(w => wordKey(w.t)), c: p.words[0].c.filter(c => p.words[1].c.includes(c)) }))); } return ready.get(pairs); };
// Perechile care se pot juca acum: amândouă cuvintele în aceeași categorie aleasă și permisă de filtre.
export function eligible(state, pairs, content) { const on = chosenCategories(state).map(c => c.id); return allPairs(pairs, content).filter(p => p.c.some(c => on.includes(c))); }

// Ordinea regulilor, când nu încap toate: 1. numai perechi permise; 2. nu perechea de runda trecută; 3. nicio repetare până nu s-au jucat toate; 4. niciun cuvânt din runda trecută (avoid, din orice mod); 5. cuvintele, cât mai departe de ultima lor apariție.
// 2 nu se bate cap în cap cu 3: perechea trecută e mereu bifată, deci poate reveni numai la început de ciclu. Întoarce { pair, pairs, ended } sau null.
export function choosePair(list, all, { done, log }, avoid, rnd) {
  if (!list.length) return null;
  const left = list.filter(p => !done.includes(p.id)), again = !left.length, prefer = (l, ok) => { const x = l.filter(ok); return x.length ? x : l; };
  const from = prefer(prefer(again ? list : left, p => p.id !== log.at(-1)), p => !p.same.some(w => avoid.includes(w)));
  const by = new Map(all.map(p => [p.id, p.same])), ago = new Map(log.flatMap((id, i) => (by.get(id) || []).map(w => [w, log.length - i]))), age = p => Math.min(...p.same.map(w => ago.get(w) ?? Infinity));
  const limit = Math.min(guard(list.length), Math.max(...from.map(age)) - 1), pair = rnd.pick(from.filter(p => age(p) > limit)); // fereastra se strânge singură până rămâne ceva
  return { pair, ended: !again && left.length === 1, pairs: { done: [...(again ? done.filter(id => !list.some(p => p.id === id)) : done), pair.id], log: [...log, pair.id].slice(-LOG) } }; // la reluare se golesc numai perechile din selecție
}
