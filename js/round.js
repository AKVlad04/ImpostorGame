// Fluxul unei runde deja împărțite: cui îi vine rândul, ce scrie pe carte, ce urmează după acuzație. Pur, fără DOM.
//
// Runda o face motorul (engine/), prin engine.deal(state), și are forma:
//   id, mode 'clasic'|'diferit'|'unul'|'tabere' (câmpurile lui sunt în teams.js), announced (modul a fost ales de joc), chaos (câți sunt se află la vot), know (impostorii se cunosc), help, kind 'normal'|'toti'|'nimeni', split (indicii contradictorii), calls ['toti', 'nimeni'] (ce se mai poate spune la vot), retry (are a doua acuzație), k (câți nume se acuză; într-o surpriză, nu câți impostori sunt),
//   imps [id], order [id], starter id, word ('' la „Toți”), cat (nu la „Cuvânt diferit”), pair (id-ul perechii), hints { idImpostor: text } sau null, ended (categoria s-a terminat), other (al doilea cuvânt), target (id, la „Unul dintre noi”)
// Restul câmpurilor le ține fluxul de aici: done, seen, turn, single, sel (lista încă neconfirmată de la acuzație; null = nu suntem acolo), accused [id], called ('toti' sau 'nimeni', dacă asta a spus masa), first [id] (prima acuzație, greșită, când urmează a doua), outcome, timerEnd. Răsturnarea de situație (twists.js): twist { id, after (vine după primul tur), seen }, tour (se așteaptă semnalul că primul tur s-a terminat). La votul secret: secret, named (după verdict se vede cine pe cine a votat), vote (vote.js), iar după final tally (numai totalurile).
import { isTeamRound } from './teams.js';
import { twistDue } from './twists.js';
import { decided, isVote } from './vote.js';

export const begin = dealt => ({ ...dealt, done: [], seen: {}, turn: dealt.order[0], single: null, sel: null, accused: null, called: null, outcome: null, timerEnd: 0 });

// Ce vede un jucător: mereu un rând mare și unul mic, indiferent de rol; la „Impostorii se cunosc”, ei au în cel mic și numele celorlalți. name(id) dă numele.
export function secretFor(r, id, name) {
  const v = cardFor(r, id); return r.know && r.imps.includes(id) ? { ...v, small: `${v.small}\nCu tine: ${list(r.imps.filter(x => x !== id).map(name))}` } : v;
}
function cardFor(r, id) {
  const imp = r.imps.includes(id);
  if (r.mode === 'tabere') return { big: r.sides[0].includes(id) ? r.word : r.other, small: 'Găsește-i pe cei cu același cuvânt.' };
  if (r.mode === 'diferit') return { big: imp ? r.other : r.word, small: 'Cineva poate avea alt cuvânt. Poate chiar tu.' };
  if (r.mode === 'unul') return imp ? { big: 'Ești impostorul', small: 'Secretul e cineva de la masă.' }
    : id === r.target ? { big: 'Tu ești!', small: 'Vorbește despre tine ca despre altcineva.' } : { big: r.word, small: 'Descrie persoana fără s-o numești.' };
  const none = r.help === 'nimic';
  if (imp) return { big: 'Ești impostorul', small: none ? 'Nu știi nimic. Succes!' : r.help === 'indiciu' ? r.hints ? 'Indiciu: ' + r.hints[id] : 'Fără indiciu. Categoria: ' + r.cat : r.cat };
  return { big: r.word, small: none ? 'Nu rosti categoria.' : r.cat };
}

const GROUP = ['toti', 'nimeni'];
export const isGroup = id => GROUP.includes(id); // răspuns despre toată masa, nu un jucător
// O rundă citită de pe telefon: întreagă, neterminată și cu jucători care există. ids = id-urile găștii.
export function isRound(r, ids) {
  const all = l => Array.isArray(l) && l.length === r.k && l.every(id => r.imps.includes(id)), text = x => typeof x === 'string' && x.length > 0, some = l => Array.isArray(l) && new Set(l).size === l.length && l.every(id => r.order.includes(id)), picked = l => l == null || some(l) && l.length <= r.k || Array.isArray(l) && l.length === 1 && !!r.calls?.includes(l[0]); // rundele de dinainte n-au sel, calls, first
  const again = () => r.retry === true && some(r.first) && r.first.length === r.k && !all(r.first) && (r.sel == null || found(r).every(id => r.sel.includes(id)) && r.sel.every(id => found(r).includes(id) || !r.first.includes(id)));
  const flow = () => !!r && typeof r === 'object' && text(r.id) && Array.isArray(r.order) && r.order.length >= 3 && r.order.every(id => ids.includes(id)) && some(r.order) && some(r.imps) && some(r.done)
    && r.order.includes(r.turn) && r.order.includes(r.starter) && (r.single === null || r.order.includes(r.single)) && !!r.seen && typeof r.seen === 'object' && Object.values(r.seen).every(Number.isFinite) && Number.isFinite(r.timerEnd) && r.outcome === null
    && (r.vote == null || r.secret === true && !waiting(r).length) && (r.twist == null || typeof r.twist === 'object' && typeof r.twist.id === 'string');
  return flow() && (r.mode === 'tabere' ? isTeamRound(r) : ['clasic', 'diferit', 'unul'].includes(r.mode) && ['normal', 'toti', 'nimeni'].includes(r.kind) && Number.isInteger(r.k) && r.k > 0 && r.imps.length === { normal: r.k, toti: r.order.length, nimeni: 0 }[r.kind] && (r.calls === undefined || Array.isArray(r.calls) && r.calls.every(x => GROUP.includes(x)))
    && picked(r.sel) && (r.first == null || r.kind === 'normal' && again()) && (r.accused === null || some(r.accused) && all(r.accused)) && (r.vote == null || isVote(r))
    && (text(r.word) || r.kind === 'toti') && (r.mode !== 'diferit' || text(r.other) && r.other !== r.word) && (r.mode !== 'unul' || r.kind === 'toti' || r.order.includes(r.target) && !r.imps.includes(r.target)) && (r.mode !== 'clasic' || text(r.cat) && text(r.help) && (r.help !== 'indiciu' || r.hints === null || !!r.hints && r.imps.every(id => text(r.hints[id])))));
}
// De unde se continuă: mereu un ecran fără secret, la același jucător.
export const resumeAt = r => r.accused ? 'guess' : r.single || waiting(r).length ? 'handoff' : r.vote && !r.first ? decided(r) ? 'tally' : 'vote' : r.sel ? 'accuse' : twistDue(r) ? 'twist' : 'discuss';

export const waiting = r => r.order.filter(id => !r.done.includes(id));
// „Am văzut”: întoarce runda și ecranul următor.
export function confirm(r) {
  if (r.single) return [{ ...r, single: null }, 'discuss'];
  const n = { ...r, done: r.done.includes(r.turn) ? r.done : [...r.done, r.turn] }, next = waiting(n)[0];
  return next ? [{ ...n, turn: next }, 'handoff'] : [n, 'discuss'];
}
// Alt jucător: la rând ('next') sau numai o privire pentru cine a uitat ('forgot').
export const giveTo = (r, id, why) => why === 'forgot' ? { ...r, turn: id, single: id, seen: { ...r.seen, [id]: 0 } } : { ...r, turn: id, single: null };
// Câți dintre acuzați sunt impostori
export const caught = r => r.imps.filter(id => r.accused.includes(id)).length;
export const isSpecial = r => r.kind !== 'normal' || !!r.split;
// Impostorii găsiți din prima acuzație; rămân aleși la a doua.
export const found = r => (r.first || []).filter(id => r.imps.includes(id));
// Acuzația: întoarce runda și ecranul următor. ids = exact k nume, [] = „Fără acuzație”, ['toti'] sau ['nimeni'].
// Cu „A doua acuzație”, prima listă greșită duce înapoi la 'accuse', o singură dată; cine renunță atunci a pierdut.
export function accuse(r, ids) {
  if (r.outcome) throw Error('Runda e terminată');
  const called = isGroup(ids[0]) ? ids[0] : null, n = { ...r, sel: null, called, accused: called ? [] : ids }, end = outcome => [{ ...n, outcome }, 'results'];
  if (!called && ids.length && (ids.length !== r.k || new Set(ids).size !== r.k || !ids.every(id => r.order.includes(id)))) throw Error(`Lista are exact ${r.k} nume`);
  if (r.first && ids.length && (called || !found(r).every(id => ids.includes(id)) || ids.some(id => r.first.includes(id) && !r.imps.includes(id)))) throw Error('Se schimbă numai numele greșite');
  if (r.kind !== 'normal') return end(r.kind);
  if (!called && !ids.length) return r.first ? [{ ...n, accused: r.first, outcome: 'scapat' }, 'results'] : end('sarit');
  if (caught(n) === r.k) return [n, 'guess'];
  if (r.retry && !r.first && !called) { const next = { ...r, first: ids }; return [{ ...next, sel: found(next) }, 'accuse']; }
  return end('scapat'); // regula „toți”: unul scăpat înseamnă că au câștigat toți
}

export const list = n => n.length > 1 ? n.slice(0, -1).join(', ') + ' și ' + n[n.length - 1] : n[0] || '';
// Titlul și fraza finalului; la „Cuvânt diferit”, și cine a câștigat (win), fiindcă până atunci nimeni nu-și știa echipa. name(id) dă numele, deja pregătit pentru pagină.
export function verdict(r, name) {
  const many = r.imps.length > 1, imp = list(r.imps.map(name)), who = (many ? 'Impostorii erau ' : 'Impostorul era ') + imp + '.', a = list((r.accused || []).map(name)), n = r.outcome === 'scapat' ? caught(r) : 0, knew = r.mode === 'unul' ? 'despre cine vorbeați' : 'cuvântul', all = r.imps.length, both = (all === 2 ? 'amândoi' : 'toți ' + all) + (r.first ? ', din a doua încercare' : '');
  if (r.outcome === 'toti') return r.called === 'toti' ? { title: 'V-ați dat de gol!', line: 'Toți erați impostori și ați recunoscut.' } : { title: 'Toți ați mințit!', line: a ? `Ați acuzat pe ${a}. Corect, dar și restul erau impostori.` : r.called ? 'Ați zis „nimeni”. Erați impostori toți, până la ultimul.' : 'Toți erați impostori și n-a recunoscut nimeni.' };
  if (r.outcome === 'nimeni') return r.called === 'nimeni' ? { title: 'Ce gașcă cinstită!', line: 'Nu era niciun impostor și v-ați crezut pe cuvânt.' } : { title: 'Degeaba!', line: (a ? `Ați acuzat pe ${a}. ` : r.called ? 'Ați zis „toți”. ' : '') + 'Nu era niciun impostor, doar priviri suspecte.' };
  const said = r.called && (r.called === 'toti' ? 'Ați zis că toți sunteți impostori. ' : r.mode === 'diferit' ? 'Ați zis că nimeni n-are alt cuvânt. ' : 'Ați zis că nu e niciun impostor. ') + (many ? `Erau ${all}.` : r.mode === 'diferit' ? `Îl avea ${imp}.` : who);
  if (r.mode === 'diferit') return {
    prins: { title: many ? 'Prinși!' : 'Prins!', line: many ? `I-ați găsit pe ${both}. N-au ghicit cuvântul vostru.` : `Ați arătat bine: ${imp}. N-a ghicit cuvântul vostru.`, win: 'Câștigă civilii.' },
    ghicit: { title: many ? 'Au ghicit!' : 'A ghicit!', line: many ? `I-ați găsit pe ${both}. Dar v-au ghicit cuvântul.` : `Ați arătat bine: ${imp}. Dar v-a ghicit cuvântul.`, win: many ? 'Câștigă impostorii.' : 'Câștigă impostorul.' },
    scapat: { title: 'Păcăliți!', line: said || (many ? n ? `Ați găsit ${n} din ${all}. ` : `N-ați găsit niciunul din ${all}. ` : '') + `Ați acuzat pe ${a}.`, win: many ? 'Câștigă impostorii.' : 'Câștigă impostorul.' },
    sarit: { title: 'Asta a fost', line: 'Fără acuzație.', win: 'Nu câștigă nimeni.' },
  }[r.outcome];
  return {
    prins: many ? { title: 'Prinși!', line: r.first ? 'I-ați găsit pe toți, din a doua încercare.' : 'I-ați găsit pe toți.' } : { title: 'Prins!', line: who },
    scapat: { title: 'Păcăliți!', line: said || (many ? (n ? `Ați prins ${n} din ${r.imps.length} impostori.` : `N-ați prins niciunul din cei ${r.imps.length} impostori.`) + ` Ați acuzat pe ${a}.` : (a ? 'Ați acuzat pe ' + a + '. ' : '') + who) },
    ghicit: many ? { title: 'Au ghicit!', line: 'I-ați găsit pe toți. Dar știau ' + knew + '.' } : { title: 'A ghicit!', line: 'Ați arătat bine: ' + imp + '. Dar știa ' + knew + '.' },
    sarit: { title: 'Asta a fost', line: 'Fără acuzație. ' + (many ? 'Ei erau impostorii.' : who) },
  }[r.outcome];
}
