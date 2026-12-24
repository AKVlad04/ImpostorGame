// Ecranele unei runde, în afară de dezvăluire. Niciunul nu arată un rol sau un cuvânt înainte de final.
import { MODES } from '../config.js';
import { esc } from '../dom.js';
import { found, isGroup, list, verdict, waiting } from '../round.js';
import { twistOf } from '../twists.js';
import { byId, chip, figure, go, link, nameOf, piece, quitButton, seats, sign, team } from '../view.js';

export function handoff(state) {
  const r = state.round, name = nameOf(state)(r.turn), n = r.done.length + 1, of = r.order.length;
  return `<div class="sus">${quitButton}<ol class="track" aria-label="${n} din ${of}">${r.single ? '' : r.order.map((_, k) => `<li class="${k < n ? 'done' : ''}"></li>`).join('')}</ol></div><div class="afis">${chip(byId(state, r.turn), 'jos', 'mare', '')}</div>
  <div class="to">${r.announced && !r.done.length ? `<p class="anunt">Jucăm: ${MODES[r.mode].name}</p>` : ''}<p>Telefonul merge la</p><h2 data-fit="88,32">${name}</h2></div>${go(`Sunt ${name}`, 'im')}<div class="under">${r.single ? '<p>Doar o privire.</p>' : `<p>${n} din ${of}</p>`}${r.single || r.seen[r.turn] ? '' : link('Alt jucător', 'other')}</div>`;
}

export function pick(state) {
  const forgot = state.ui.pickFor === 'forgot', ids = forgot ? state.round.order : waiting(state.round);
  return `<header><h2>${forgot ? 'Cine a uitat?' : 'Cine are telefonul?'}</h2></header>${seats(state, ids, id => `data-do="turn:${id}"`)}<div class="foot">${go('Înapoi', 'go:' + (forgot ? 'discuss' : 'handoff'))}${forgot ? '' : link(state.round.mode === 'unul' ? 'Schimbă runda' : 'Schimbă runda, cuvânt nou', 'start')}</div>`;
}

// Cartea care schimbă regula unui singur tur. Aceeași pentru toată masa; nu spune nimic despre roluri.
export function twist(state) {
  const r = state.round, t = twistOf(r);
  return `<div class="sus">${quitButton}</div><div class="rast"><div class="rc"><p>Răsturnare de situație</p>${sign(r.twist.after ? 4 : 2)}<h2>${t.title}</h2><p class="rg">${t.text}</p></div></div><div class="to"><p>${r.twist.after ? 'Încă un tur, cu regula asta. Apoi discutați liber.' : `Primul tur se joacă așa. Începe ${nameOf(state)(r.starter)}.`}</p></div><div class="end">${go('Să începem', 'turned')}</div>`;
}

export function discuss(state) {
  const r = state.round, name = nameOf(state), k = r.order.indexOf(r.starter), line = r.order.slice(k + 1).concat(r.order.slice(0, k)), teams = r.mode === 'tabere', rule = r.twist?.seen && twistOf(r);
  const then = teams ? 'Apoi fiecare își alege în secret echipa.' : r.chaos ? 'Câți impostori sunt, aflați la vot.' : r.secret ? r.k > 1 ? `Apoi fiecare votează ${r.k} suspecți.` : 'Apoi votați în secret.' : r.k > 1 ? `Apoi alegeți împreună ${r.k} suspecți.` : 'Apoi, la 3, 2, 1, arătați cu degetul!';
  return `<div class="sus">${quitButton}</div><div class="bubble"><p>Începe</p><h2 data-fit="80,28">${name(r.starter)}</h2><p class="how">${rule ? `<b>${rule.title}.</b> ${rule.text}` : `${r.tour === false ? 'Acum discutați liber.' : 'Câte un indiciu fiecare.'} ${then}`}</p></div><div class="vorb">${chip(byId(state, r.starter), 'jos', 'mare', '')}${state.settings.timer ? '<p class="clock" data-timer role="timer"></p>' : ''}</div><ol class="line" tabindex="0" aria-label="Ordinea indiciilor">${line.map(id => `<li>${figure(byId(state, id).character, 'jos', '', 'mic')}<b>${name(id)}</b></li>`).join('')}</ol><div class="end">${r.tour ? go('Am terminat turul', 'tour') : r.secret && !r.first ? go(teams ? 'Alegem echipele' : 'Trecem la vot', 'vote') : go(r.chaos ? 'Trecem la vot' : 'Am votat', 'go:accuse')}${link(r.mode === 'unul' ? 'Am uitat cine e' : 'Am uitat cuvântul', 'forgot')}</div>`;
}
// Cronometrul scrie direct în pagină; întoarce oprirea. onEnd se cheamă numai când timpul expiră sub ochii mesei, nu și la o revenire târzie.
export function startClock(el, end, onEnd) {
  const t = el.querySelector('[data-timer]'); if (!t || !end) return () => {};
  // Timpul se socotește din ora de final, deci merge și în fundal. La revenire se arată imediat; după expirare nu se mai atinge nimic.
  const doc = el.ownerDocument, stop = () => { clearInterval(id); doc.removeEventListener('visibilitychange', tick); };
  const tick = () => { const l = Math.max(0, Math.ceil((end - Date.now()) / 1000)); t.textContent = l ? Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0') : 'Timpul a trecut'; t.classList.toggle('over', !l); if (!l) { stop(); if (Date.now() - end < 2000 && !doc.hidden) onEnd?.(); } };
  const id = setInterval(tick, 500); doc.addEventListener('visibilitychange', tick); tick(); return stop;
}

// Câți impostori caută masa; în Haos se află abia la vot.
export const howMany = r => r.k > 1 ? `Erau ${r.k} ${r.mode === 'diferit' ? 'cu alt cuvânt' : 'impostori'}.` : `Era un ${r.mode === 'diferit' ? 'singur alt cuvânt' : 'impostor'}.`;
export const SAY = other => ({ toti: 'Toți sunt impostori', nimeni: other ? 'Nimeni n-are alt cuvânt' : 'Nimeni nu e impostor' });
export function accuse(state) {
  const { round: r, ui } = state, sel = r.sel || [], other = r.mode === 'diferit', many = r.k > 1, n = sel.length, all = isGroup(sel[0]), ready = all || n === r.k, right = found(r), wrong = id => r.first?.includes(id) && !right.includes(id);
  const radio = id => `role="${many ? 'checkbox' : 'radio'}" aria-checked="${sel.includes(id)}" data-do="sel:${id}" ${r.first?.includes(id) ? `disabled class="${wrong(id) ? 'gresit' : 'gasit'}"` : ''}`, tag = id => wrong(id) ? '<small>nevinovat</small>' : right.includes(id) ? `<small>${other ? 'alt cuvânt' : 'impostor'}</small>` : '';
  const calls = r.first ? [] : r.calls || [], say = SAY(other);
  const title = r.first ? ['Încă o încercare', right.length ? `Ați găsit ${right.length} din ${r.k}. Înlocuiți numele greșite.` : `Niciunul dintre ei. Alegeți alți ${r.k}.`] : null;
  return `<header><h2>${title ? title[0] : r.chaos ? howMany(r) : other ? 'Cine are alt cuvânt?' : many ? 'Pe cine acuzați?' : 'Pe cine ați arătat?'}</h2>${title ? `<p>${title[1]}</p>` : r.chaos ? '<p>Pe cine acuzați?</p>' : ''}</header>${seats(state, r.order, radio, many ? 'Jucătorii acuzați' : 'Jucătorul acuzat', many ? 'group' : 'radiogroup', tag)}${calls.length ? `<div class="nobs">${calls.map(c => `<button class="nob" ${radio(c)}>${say[c]}</button>`).join('')}</div>` : ''}<div class="foot">${many ? `<p role="status">${esc(ui.note) || (all ? 'Un răspuns pentru toată masa.' : n ? `${n} din ${r.k} selectați.` : `Alegeți ${r.k} persoane.`)}</p>` : ''}${go('Acuzăm', 'accuse', '', ready ? '' : 'disabled')}${link(r.first ? 'Renunțăm' : 'Fără acuzație', 'skip')}</div>`;
}

export function guess(state) {
  const ids = state.round.accused, id = ids[0], other = state.round.mode === 'diferit', ask = other ? 'Ce cuvânt au primit ceilalți?' : state.round.mode === 'unul' ? 'Despre cine vorbeau ceilalți?' : 'Care era cuvântul?'; // toți cei acuzați sunt impostori aici
  if (ids.length > 1) return `<div class="afis">${team(state, ids, 'sus')}</div><div class="to"><p>I-ați găsit pe toți. Mai au o șansă, împreună:</p><h2 class="q">${ask}</h2></div><div class="pair">${go('Au ghicit', 'guess:ghicit')}${go('N-au ghicit', 'guess:prins', 'alt')}</div>`;
  return `<div class="afis">${chip(byId(state, id), 'sus', 'mare', '')}</div><div class="to"><p>${nameOf(state)(id)} ${other ? 'are alt cuvânt' : 'e impostor'}. Mai are o șansă:</p><h2 class="q">${ask}</h2></div><div class="pair">${go('A ghicit', 'guess:ghicit')}${go('N-a ghicit', 'guess:prins', 'alt')}</div>`;
}

const BACKDROP = { prins: '<path d="M0 0h100v100H0z"/>', scapat: '<path d="M8 100V46a34 42 0 0 1 68 0v54z"/>', ghicit: '<ellipse cx="50" cy="54" rx="44" ry="48"/>', sarit: '<path d="M0 0h50a50 50 0 0 1 50 50v50H50A50 50 0 0 1 0 50z"/>' };
export function results(state) {
  const r = state.round, name = nameOf(state), o = r.outcome, v = verdict(r, name), group = o === 'toti' || o === 'nimeni', many = r.imps.length > 1, pose = { prins: 'zbor', ghicit: 'sus' }[o] || 'salut', who = byId(state, r.imps[0]), more = r.order.length > 8 ? r.order.length - 7 : 0, shown = more ? r.order.slice(0, 7) : r.order;
  const art = group ? `<div class="grup ${o}">${shown.map((id, i) => `<span style="--i:${i}">${chip(byId(state, id), o === 'toti' ? 'sus' : 'salut', o === 'toti' ? 'iesit' : '')}<b style="--l:${piece(byId(state, id).name)}">${name(id)}</b></span>`).join('')}${more ? `<span class="rest" style="--i:7"><em>+${more}</em><b>${o === 'toti' ? 'tot impostori' : 'tot cinstiți'}</b></span>` : ''}</div>`
    : `<div class="scena ${o} ${many ? 'multi' : ''} k${who.seat % 4}"><svg class="fund" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${BACKDROP[o]}</svg>${many ? team(state, r.imps, pose, '', id => o === 'scapat' && r.accused.includes(id) ? ' <small>prins</small>' : '') : figure(who.character, pose, 'iese', o === 'scapat' ? 'g="s"' : '')}${o === 'prins' ? `<div class="bars">${'<i></i>'.repeat(4)}</div>` : ''}</div>`;
  const word = r.kind === 'toti' ? `<p class="was"><span>${r.mode === 'unul' ? 'Persoana secretă' : 'Cuvântul'}</span> <b>nu exista</b></p>` : r.mode === 'unul' ? `<div class="was tinta">${figure(byId(state, r.target).character, 'salut', '', 'mic')}<p><span>Persoana secretă</span> <b>${esc(r.word)}</b></p></div>` : r.other && r.kind === 'normal' ? `<dl class="was doua"><div><dt>Civilii au avut</dt><dd>${esc(r.word)}</dd></div><div><dt>${many ? 'Impostorii' : name(r.imps[0])}</dt><dd>${esc(r.other)}</dd></div></dl>` : `<p class="was"><span>Cuvântul</span> <b>${esc(r.word)}</b>${r.cat ? `<span class="cat">${esc(r.cat)}</span>` : ''}</p>`;
  const clash = r.split ? `<dl class="was doua">${[...new Set(r.imps.map(id => r.hints[id]))].map(h => `<div><dt>${list(r.imps.filter(id => r.hints[id] === h).map(name))}</dt><dd>„${esc(h)}”</dd></div>`).join('')}</dl>` : '';
  const won = state.settings.score && r.won, ids = Object.keys(won || {}), n = won && won[ids[0]], side = ids.length === r.order.length ? 'Fiecare ia' : ids.every(id => r.imps.includes(id)) ? many ? 'Fiecare impostor ia' : 'Impostorul ia' : 'Fiecare civil ia';
  const extra = [v.win || '', won ? ids.length ? `${side} ${n === 1 ? '1 punct' : n + ' puncte'}.` : 'Fără puncte.' : '', r.ended ? `Ați jucat toate ${r.other ? 'perechile din categoriile alese' : `cuvintele din „${esc(r.cat)}”`}. O luăm de la capăt.` : ''].filter(Boolean).join(' ');
  return `<div class="res o-${o}">${art}${group || r.split ? `<p class="anunt">${r.split ? 'Indicii contradictorii' : 'Rundă-surpriză'}</p>` : ''}<h2 data-fit="78,34">${v.title}</h2><p class="ln">${v.line}</p>${word}${clash}${extra ? `<p class="pct">${extra}</p>` : ''}<div class="end">${go('Încă o rundă', 'start')}<div class="under">${link('Acasă', 'go:home')}${r.tally ? link('Vezi voturile', 'go:votes') : ''}${state.settings.score ? link('Scorul serii', 'go:scores') : ''}</div></div></div>`;
}

export function scores({ players, scores: s, round }) { // tablă de scor tipărită: un punct, o căsuță
  const l = players.filter(p => s[p.id]).sort((a, b) => s[b.id] - s[a.id]), max = Math.max(6, l.length ? s[l[0].id] : 0), top = Math.min(12, max), full = p => Math.ceil(s[p.id] * top / max); // peste 12 puncte, căsuțele arată proporția
  return `<header><h2>Scorul serii</h2></header>${l.length ? `<ol class="tabla" tabindex="0" aria-label="Clasament">${l.map(p => `<li class="k${p.seat % 4}">${figure(p.character, 'jos', '', 'mic')}<div><b>${esc(p.name)}</b><span class="cas" style="--n:${top}">${Array.from({ length: top }, (_, i) => `<i class="${i < full(p) ? 'on' : ''}"></i>`).join('')}</span></div><em>${s[p.id]}</em></li>`).join('')}</ol>` : '<p>Încă nimeni n-a luat puncte.</p>'}<div class="foot">${go('Înapoi', 'go:' + (round ? 'results' : 'home'))}${l.length ? link('Ia-o de la zero', 'ask:scor') : ''}</div>`;
}

// resumed = jocul tocmai s-a redeschis în mijlocul unei runde
export const quit = ({ ui }) => `<div class="afis">${sign(7, 'uriasa')}</div><div class="to"><h2 class="q">${ui.resumed ? 'Continuăm runda?' : 'Strângem cărțile?'}</h2><p>Dacă ieșiți, rolurile se pierd.</p></div><div class="end">${go('Continuă runda', 'stay')}${link('Ieși din rundă', 'leave')}</div>`;
