// Motorul de joc: din starea aplicației face o rundă. Fără DOM, fără stocare; hazardul și ceasul vin din afară.
import { CATEGORIES } from '../config.js';
import { minPlayers, present } from '../players.js';
import { RETRY_FROM, chaosOn, impostorCount, maxImpostors, strangers, suggestedImpostors, surpriseKinds, surpriseRate } from '../rules.js';
import { isSpecial } from '../round.js';
import { teamPicks } from '../teams.js';
import { TWISTS, twistFits } from '../twists.js';
import { points } from './outcome.js';
import { allPairs, choosePair, eligible } from './pairs.js';
import { createRandom } from './random.js';
import { choose, lastWord, mark, pools } from './words.js';

const PAIR = 'perechi'; // last, după o rundă „Cuvânt diferit” sau „Două tabere”: cuvintele ei sunt cele ale ultimei perechi
const STARTS = .75, RECENT = [.25, .5, .75]; // în Clasic, impostorul începe mai rar; la fel cine a început acum una, două sau trei runde

export function createEngine({ content, pairs = [], u32, now = Date.now }) {
  const rnd = createRandom(u32), soon = []; // ce nu e încă gata: interfața le arată oprite
  const all = allPairs(pairs, content), pairCount = Object.fromEntries(CATEGORIES.map(c => [c.id, all.filter(p => p.c.includes(c.id)).length])); // câte perechi are fiecare categorie: interfața arată unde se poate juca
  const before = state => state.last === PAIR ? all.find(p => p.id === state.pairs.log.at(-1))?.same || [] : [lastWord(state, content)];
  // Modul rundei: cel ales sau, la „Surprinde-ne”, unul care se poate juca acum, altul decât cel de runda trecută dacă există. null = nu se poate juca niciunul.
  function modeFor(state, n) {
    if (state.settings.mode !== 'surprinde') return state.settings.mode;
    const paired = eligible(state, pairs, content).length, can = [pools(state, content).length && 'clasic', paired && 'diferit', n >= minPlayers('unul') && 'unul', paired && n >= minPlayers('tabere') && 'tabere'].filter(Boolean), other = can.filter(m => m !== state.lastMode);
    return can.length ? rnd.pick(other.length ? other : can) : null;
  }
  // Persoana secretă: un civil, altul decât ultimii doi cât rămân cel puțin trei de ales, altfel măcar altul decât ultimul.
  function targetFor(order, imps, recent) {
    const civil = order.filter(id => !imps.includes(id)), far = civil.filter(id => !recent.includes(id)); return rnd.pick(far.length >= 3 ? far : civil.filter(id => id !== recent[0]));
  }
  // 40% Toți, 40% Nimeni, 20% Indicii. Partea unui tip nepotrivit trece la Toți și Nimeni, niciodată la Indicii, care rămân rare: ce nu are unde trece se pierde.
  function surprise(can) {
    const group = can.filter(x => x !== 'indicii'); return can.includes('indicii') && rnd.int(5) === 0 ? 'indicii' : group.length ? rnd.pick(group) : 'normal';
  }
  // Răsturnarea de situație: niciodată peste o surpriză sau în runda de după alta, iar una deja jucată revine abia după ce au ieșit toate cele potrivite.
  // tour = runda așteaptă semnalul „Am terminat turul”; îl cer toate rundele cât opțiunea e pornită, ca nimeni să nu afle dinainte dacă urmează ceva.
  function twist(d, state) {
    const { settings: s, twists } = state, r = d?.round; if (!r || !s.twists) return d; const plain = { ...d, round: { ...r, tour: true } };
    if (isSpecial(r) || twists.rest || rnd.int(100) >= s.twistRate) return plain;
    const cats = r.pair ? all.find(p => p.id === r.pair).c : [d.last], can = TWISTS.filter(t => twistFits(t, { mode: r.mode, help: s.help, cats, own: !r.pair && state.custom.some(c => c.id === d.last) }));
    const left = can.filter(t => !twists.done.includes(t.id)), t = rnd.pick(left.length ? left : can.filter(x => x.id !== twists.done.at(-1))), after = t.cand === 'dupa' || rnd.int(2) === 1;
    return { ...plain, round: { ...r, tour: after, twist: { id: t.id, after, seen: false } }, twists: { done: [...(left.length ? twists.done : twists.done.filter(id => !can.some(x => x.id === id))), t.id], rest: true } }; // rest cade la finalul primei runde fără răsturnare (actions.js)
  }
  return {
    soon, points, pairCount, draw: rnd.draw, // draw: tragerea la sorți de la votul secret
    deal(state) { return twist(this.dealRound(state), state); },
    // Întoarce runda și ce s-a schimbat în istoric (history, recent sau pairs; last; starters; targets; lastMode; calm), de scris împreună, sau null dacă nu e niciun cuvânt de ales.
    dealRound(state) {
      const s = state.settings, off = soon.find(x => x === s.mode || s[x]); if (off) throw Error('Mod sau opțiune indisponibilă: ' + off);
      const order = present(state.players).map(p => p.id), n = order.length, mode = modeFor(state, n); if (!mode) return null; if (n < minPlayers(mode)) throw Error(`„${mode}” se joacă de la ${minPlayers(mode)}`);
      if (mode === 'tabere') { // două echipe la întâmplare; la număr impar, a doua are unul în plus, iar care cuvânt îi revine hotărăște tot hazardul
        const c = choosePair(eligible(state, pairs, content), all, state.pairs, before(state), rnd); if (!c) return null;
        const mixed = rnd.draw(order, n), half = n >> 1, turned = rnd.int(2), [word, other] = [c.pair.words[turned], c.pair.words[1 - turned]].map(w => w.t), starter = rnd.weighted(order, id => RECENT[state.starters.indexOf(id)] ?? 1);
        return { round: { id: now().toString(36) + '-' + rnd.int(2 ** 32).toString(36), mode, announced: s.mode === 'surprinde', kind: 'normal', k: Math.max(...teamPicks(n)), order, imps: [], sides: [mixed.slice(0, half), mixed.slice(half)], starter, pair: c.pair.id, word, other, hints: null, ended: c.ended }, pairs: c.pairs, last: PAIR, starters: [starter, ...state.starters].slice(0, RECENT.length), lastMode: mode };
      }
      const chaos = chaosOn(s, n), k = chaos ? rnd.weighted(Array.from({ length: maxImpostors(n) }, (_, i) => i + 1), i => i === suggestedImpostors(n) ? 2 : 1) : impostorCount(s.impostors, n), drawn = rnd.draw(order, k); // rolurile întâi: nimic din ce urmează nu le poate influența
      const words = mode === 'clasic' ? pools(state, content) : [], split = words.filter(p => p.words.every(w => w.split.length)); // categoriile grupului n-au indicii divergente
      const can = s.surprises ? surpriseKinds(state, n, mode, k).filter(x => x !== 'indicii' || split.length) : [], kind = can.length && !state.calm && rnd.int(100) < surpriseRate(s) ? surprise(can) : 'normal', every = kind === 'toti', imps = every ? order : kind === 'nimeni' ? [] : drawn;
      const start = weight => rnd.weighted(order, id => (imps.includes(id) ? weight : 1) * (RECENT[state.starters.indexOf(id)] ?? 1)), then = starter => [starter, ...state.starters].slice(0, RECENT.length); // indexOf = cea mai recentă apariție
      const base = { id: now().toString(36) + '-' + rnd.int(2 ** 32).toString(36), mode, announced: s.mode === 'surprinde', chaos, know: s.know && !strangers(s, n, k, mode), retry: s.retry && k >= RETRY_FROM, calls: can.filter(x => x !== 'indicii'), kind: kind === 'indicii' ? 'normal' : kind, split: kind === 'indicii', k, order, imps }; // calls = ce se mai poate spune la vot; k rămâne cel obișnuit și într-o surpriză
      const after = starter => ({ starters: then(starter), lastMode: mode, ...(kind === 'normal' ? {} : { calm: 1 }) }); // datoria unei runde normale se scrie la împărțire: o surpriză abandonată nu poate fi trasă din nou; se plătește numai la final (actions.js)
      if (mode === 'unul') {
        if (every) { const starter = start(STARTS); return { round: { ...base, starter, word: '', hints: null, ended: false }, ...after(starter) }; }
        const target = targetFor(order, imps, state.targets), starter = start(STARTS);
        return { round: { ...base, starter, target, word: state.players.find(p => p.id === target).name, hints: null, ended: false }, targets: [target, ...state.targets].slice(0, 2), ...after(starter) };
      }
      if (mode === 'diferit') { // nimeni nu știe ce rol are, deci rolul nu schimbă cine începe
        const c = choosePair(eligible(state, pairs, content), all, state.pairs, before(state), rnd); if (!c) return null;
        const turned = rnd.int(2), [word, other] = [c.pair.words[turned], c.pair.words[1 - turned]].map(w => w.t), starter = start(1);
        return { round: { ...base, starter, pair: c.pair.id, word, other, hints: null, ended: c.ended }, pairs: c.pairs, last: PAIR, ...after(starter) };
      }
      const c = choose(kind === 'indicii' ? split : words, state, rnd, before(state)); if (!c) return null;
      const { pool, word } = c, hints = can.includes('indicii') ? [...word.hints, ...word.split] : word.hints, hint = hints.length ? rnd.pick(hints) : null, turn = kind === 'indicii' ? rnd.int(2) : 0; // cât pot veni indicii contradictorii, ele ies și în rundele normale: altfel stilul lor ar trăda surpriza
      const starter = start(STARTS), round = { ...base, help: s.help, starter, word: every ? '' : word.text, cat: pool.name, hints: hint && Object.fromEntries(imps.map((id, i) => [id, kind === 'indicii' ? word.split[(i + turn) % 2] : hint])), ended: !every && c.ended };
      if (every) return { round, ...after(starter) }; // cuvântul a dat numai categoria și indiciul: nu l-a văzut nimeni, deci nu se bifează
      return { round, history: mark(c.history, word.same, state.custom, content), recent: c.recent, last: pool.id, ...after(starter) };
    },
  };
}
