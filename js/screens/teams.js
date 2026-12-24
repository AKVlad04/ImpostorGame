// „Două tabere”: alegerea secretă a coechipierilor, finalul și cine pe cine a ales. Până la final, nimic nu spune cât de mare e o tabără.
import { esc } from '../dom.js';
import { hit, percent, sideOf, teamPicks, winners } from '../teams.js';
import { byId, figure, go, link, nameOf, piece, seats } from '../view.js';
import { choices, voter } from '../vote.js';

export function ballot({ round: r, ui, players }) {
  const state = { players }, id = voter(r), sizes = teamPicks(r.order.length), sel = ui.picks, n = sel.length, many = r.k > 1, how = sizes.join(' sau ');
  return `<header><h2>Cine e cu tine?</h2><p>${nameOf(state)(id)} alege ${many ? how : 'un nume'}</p></header>${seats(state, choices(r, id), x => `role="${many ? 'checkbox' : 'radio'}" aria-checked="${sel.includes(x)}" data-do="mark:${x}"`, 'Cine are același cuvânt ca tine', many ? 'group' : 'radiogroup')}
  <div class="foot">${many ? `<p role="status">${esc(ui.note) || (sizes.length > 1 ? `Aleși: ${n}. Pot fi ${how}.` : `Aleși: ${n} din ${how}.`)}</p>` : ''}${go('Confirmă alegerea', 'cast', '', sizes.includes(n) ? '' : 'disabled')}${link(`Nu sunt ${nameOf(state)(id)}`, 'unbooth')}</div>`;
}

export function results(state) {
  const r = state.round, draw = r.outcome === 'remiza', name = nameOf(state), won = state.settings.score && r.won, order = draw ? [0, 1] : [+r.outcome, 1 - r.outcome], word = i => esc(i ? r.other : r.word);
  const side = i => { const t = r.order.filter(id => r.sides[i].includes(id)), n = t.length, w = r.right[i], top = !draw && i === order[0]; return `<section class="tb k${i ? 3 : 1} ${top ? 'win' : ''}"><div class="th"><h3>${word(i)}</h3><em>${percent(w, n)}</em></div><p>${top ? '<b>Tabăra câștigătoare.</b> ' : ''}${w} din ${n} ${w === 1 ? 'și-a' : 'și-au'} găsit toată echipa.</p><ul class="tm" style="--c:${n > 4 ? 5 : n}">${t.map((id, k) => `<li style="--i:${k}">${figure(byId(state, id).character, top ? 'sus' : 'jos', '', 'mic')}<b style="--l:${piece(byId(state, id).name)}">${name(id)}</b></li>`).join('')}</ul></section>`; };
  const line = draw ? r.right[0] ? 'Taberele au ghicit la fel de bine.' : 'Nimeni nu și-a găsit toată echipa.' : r.right[1 - r.outcome] ? 'Și-au găsit echipa mai bine decât ceilalți.' : 'Numai la ei și-a găsit cineva toată echipa.';
  const extra = [won ? winners(r).length ? 'Fiecare câștigător ia 1 punct.' : 'Fără puncte.' : '', r.ended ? 'Ați jucat toate perechile din categoriile alese. O luăm de la capăt.' : ''].filter(Boolean).join(' ');
  return `<div class="res rt"><h2 data-fit="60,28">${draw ? 'Remiză!' : `Câștigă „${word(order[0])}”`}</h2><p class="ln">${line}</p><div class="tbs">${order.map(side).join('')}</div>${extra ? `<p class="pct">${extra}</p>` : ''}<div class="end">${go('Încă o rundă', 'start')}<div class="under">${link('Acasă', 'go:home')}${r.named && r.vote ? link('Vezi alegerile', 'go:votes') : ''}${state.settings.score ? link('Scorul serii', 'go:scores') : ''}</div></div></div>`;
}

export function votes(state) {
  const r = state.round, name = nameOf(state);
  return `<header><h2>Alegerile</h2></header>${[0, 1].map(i => `<h3>${esc(i ? r.other : r.word)}</h3><ul class="cine">${r.sides[i].map(id => `<li><b>${name(id)}${hit(r, id) ? ' <small>toată echipa, fără greșeală</small>' : ''}</b>${r.vote.cast[id].map(x => { const ok = sideOf(r, x) === i; return `<span class="${ok ? 'da' : 'nu'}"><i aria-hidden="true">${ok ? '✓' : '✗'}</i> ${name(x)}<span class="sr">${ok ? ', corect' : ', greșit'}</span></span>`; }).join(' ')}</li>`).join('')}</ul>`).join('')}<div class="foot">${go('Înapoi', 'go:results')}</div>`;
}
