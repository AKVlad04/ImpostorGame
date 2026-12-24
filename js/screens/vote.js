// Ecranele votului secret. Până la verdict niciunul nu spune câte voturi are cineva.
import { esc } from '../dom.js';
import { count } from '../players.js';
import { isGroup, list } from '../round.js';
import { byId, chip, figure, go, link, nameOf, quitButton, seats, sign, team } from '../view.js';
import { cast, choices, places, voter } from '../vote.js';
import { SAY, howMany } from './round.js';

const spots = n => n === 1 ? 'un loc' : n + ' locuri';

export function vote(state) {
  const r = state.round, id = voter(r), name = nameOf(state)(id), n = cast(r) + 1, of = r.order.length, news = r.vote.again ? 'Revot' : r.chaos && n === 1 ? howMany(r) : '';
  return `<div class="sus">${quitButton}<ol class="track" aria-label="${n} din ${of}">${r.order.map((_, k) => `<li class="${k < n ? 'done' : ''}"></li>`).join('')}</ol></div><div class="afis">${chip(byId(state, id), 'jos', 'mare', '')}</div>
  <div class="to">${news ? `<p class="anunt">${news}</p>` : ''}<p>${r.mode === 'tabere' ? 'Își alege echipa' : 'Votează'}</p><h2 data-fit="88,32">${name}</h2>${r.named ? `<p class="fara">După verdict se poate vedea cine pe cine a ${r.mode === 'tabere' ? 'ales' : 'votat'}.</p>` : ''}</div>${go(`Sunt ${name}`, 'booth')}<div class="under"><p>${n} din ${of}</p></div>`;
}

export function ballot({ round: r, ui, players }) {
  const state = { players }, id = voter(r), k = places(r), sel = ui.picks, n = sel.length, many = k > 1, other = r.mode === 'diferit', alone = isGroup(sel[0]) || sel[0] === 'abtin', calls = r.vote.again ? [] : r.calls || [];
  const radio = x => `role="${many ? 'checkbox' : 'radio'}" aria-checked="${sel.includes(x)}" data-do="mark:${x}"`, label = 'Pe cine acuzi';
  return `<header><h2>${other ? 'Cine are alt cuvânt?' : 'Pe cine acuzi?'}</h2><p>${nameOf(state)(id)} alege ${many ? k : 'un nume'}</p></header>${seats(state, choices(r, id), radio, label, many ? 'group' : 'radiogroup')}${calls.length ? `<div class="nobs">${calls.map(c => `<button class="nob" ${radio(c)}>${SAY(other)[c]}</button>`).join('')}</div>` : ''}
  <div class="foot">${many ? `<p role="status">${esc(ui.note) || (alone ? sel[0] === 'abtin' ? 'Nu acuzi pe nimeni.' : 'Un răspuns pentru toată masa.' : `${n} din ${k} aleși.`)}</p>` : ''}<div class="urna"><button class="nob" ${radio('abtin')}>Mă abțin</button>${go('Votează', 'cast', '', alone || n === k ? '' : 'disabled')}</div>${link(`Nu sunt ${nameOf(state)(id)}`, 'unbooth')}</div>`;
}

// După ultimul buletin: egalitatea, înainte de revot, sau lista celor acuzați.
export function tally(state) {
  const r = state.round, { ids, again: a, lots } = r.vote, name = nameOf(state), names = l => list(l.map(name)), art = l => l.length === 1 ? chip(byId(state, l[0]), 'sus', 'mare', '') : l.length < 6 ? team(state, l, 'sus') : sign(4, 'uriasa');
  if (!ids) return `<div class="afis">${art(a.pool)}</div><div class="to"><h2 class="q">Egalitate!</h2><p>${a.pool.length < 6 ? 'Ei' : count(a.pool.length)} au tot atâtea voturi, pentru ${spots(a.seats)}.${a.sure.length ? ` Pe listă ${a.sure.length > 1 ? 'sunt' : 'e'} deja ${names(a.sure)}.` : ''}</p><p>Mai votați o dată, numai între ei.</p></div><div class="end">${go('Votăm din nou', 'vote')}</div>`;
  const call = isGroup(ids[0]), silent = Object.values(r.vote.cast).every(b => !b.length);
  return `<div class="afis">${call || !ids.length ? sign(call ? 5 : 1, 'uriasa') : art(ids)}</div><div class="to"><p>${ids.length ? call ? 'Peste jumătate spun:' : ids.length > 1 ? 'S-a votat.' : 'Masa acuză pe' : silent ? 'V-ați abținut cu toții.' : 'N-a ieșit nicio majoritate.'}</p><h2 class="q">${call ? SAY(r.mode === 'diferit')[ids[0]] : ids.length > 1 ? 'Masa îi acuză pe ei' : ids.length ? names(ids) : 'Fără acuzație'}</h2>${lots.length ? `<p class="fara">Tot egalitate, așa că au decis sorții: ${names(lots)}.</p>` : ''}</div><div class="end">${go('Vedem verdictul', 'verdict')}</div>`;
}

export function votes(state) {
  const r = state.round, t = r.tally, name = nameOf(state), say = SAY(r.mode === 'diferit'), said = b => b.length ? list(b.map(x => say[x] || name(x))) : 's-a abținut', out = n => n ? n === 1 ? 'O abținere.' : `${n} abțineri.` : 'Nicio abținere.';
  const table = ({ got }, label) => { // o căsuță = un vot
    const l = Object.keys(got).sort((a, b) => got[b] - got[a]), top = Math.max(6, got[l[0]]);
    return `<ol class="tabla voturi" aria-label="${label}">${l.map(id => `<li class="${t.ids.includes(id) ? 'ales' : ''}">${say[id] ? sign(5) : figure(byId(state, id).character, 'jos', '', 'mic')}<div><b>${say[id] || name(id)}</b>${t.ids.includes(id) ? `<small>${say[id] ? 'majoritate' : t.lots.includes(id) ? 'În acuzație, la sorți' : 'În acuzație'}</small>` : ''}<span class="cas" style="--n:${top}">${Array.from({ length: top }, (_, i) => `<i class="${i < got[id] ? 'on' : ''}"></i>`).join('')}</span></div><em>${got[id]}</em></li>`).join('')}</ol>`;
  };
  const who = r.named && r.vote ? `<button class="lk left" data-do="fold:who" aria-expanded="${state.ui.who}">Cine pe cine a votat</button><ul class="cine" ${state.ui.who ? '' : 'hidden'}>${r.order.map(id => `<li><b>${name(id)}</b>${said(r.vote.cast[id])}${r.vote.again ? ` · la revot: ${said(r.vote.again.cast[id])}` : ''}</li>`).join('')}</ul>` : '';
  return `<header><h2>Voturile</h2><p>${out(t.none)}</p></header>${table(t, 'Voturi primite')}${t.again ? `<h3>Revot, pentru ${spots(t.again.seats)}</h3><p>${out(t.again.none)}</p>${table(t.again, 'Voturi la revot')}` : ''}${r.first ? `<h3>A doua acuzație, la masă</h3><p>${r.accused === r.first ? 'Ați renunțat.' : list(r.accused.map(name))}</p>` : ''}${who}<div class="foot">${go('Înapoi', 'go:results')}</div>`;
}
