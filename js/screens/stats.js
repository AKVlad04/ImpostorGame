// Fișa unui jucător și clasamentele găștii.
import { MODES } from '../config.js';
import { esc } from '../dom.js';
import { count, podium } from '../players.js';
import { BOARDS, MIN_RATE, blank, board, decided as decidedOf, wins as winsOf } from '../stats.js';
import { accents, byId, figure, go, link, onPodium, sign } from '../view.js';

const pct = (w, d) => Math.round(100 * w / d) + '%';
const row = (label, n) => `<li><span>${label}</span><b>${n}</b></li>`;
// Sub MIN_RATE: piese numărate, una pe rundă, fără procent. De acolo în sus: bară și procent.
const meter = (label, w, d) => `<div class="meter"><p><span>${label}</span><b>${d ? `${w} din ${d}${d >= MIN_RATE ? ` · ${pct(w, d)}` : ''}` : 'încă nimic'}</b></p>${d >= MIN_RATE ? `<span class="bara" aria-hidden="true"><i style="width:${100 * w / d}%"></i></span>` : d ? `<span class="cas" style="--n:9" aria-hidden="true">${Array.from({ length: d }, (_, i) => `<i class="${i < w ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>`;
const part = (title, n, body, cls = '') => `<section class="parte ${cls}"><h3>${sign(n)}${title}</h3>${body}</section>`;

export function profile(state) {
  const p = byId(state, state.ui.pid), c = state.stats.players[p.id] || blank(), from = state.ui.from;
  const wins = winsOf(c), decided = decidedOf(c);
  const top = [decided >= MIN_RATE ? [pct(wins, decided), 'rata victoriilor'] : [c.rounds, c.rounds === 1 ? 'rundă' : 'runde'], [wins, wins === 1 ? 'victorie' : 'victorii'], [c.best, 'serie maximă']];
  const card = `<article class="fisa k${p.seat % 4}"><h2 data-fit="38,19">${esc(p.name)}</h2><div class="soclu">${figure(p.character, 'jos', '', `b="${podium(p.seat, accents())}"`)}</div>${c.rounds ? `<ul class="trei">${top.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('')}</ul>` : ''}</article>`;
  const modes = Object.entries(c.modes).map(([m, [n, w, d]]) => meter(`${MODES[m].name} · ${n === 1 ? '1 rundă' : n + ' runde'}`, w, d)).join('');
  const body = !c.rounds ? `<div class="gol"><p class="q">Fișă nouă, fără pete.</p><p>Se completează după primul verdict.</p></div>`
    : part('În total', 4, `<ul class="cifre">${row('Runde jucate', c.rounds)}${row('Victorii', wins)}${row('Înfrângeri', decided - wins)}</ul>${meter('Rata victoriilor', wins, decided)}${decided < MIN_RATE ? `<p class="mic">Sub ${MIN_RATE} runde sunt prea puține pentru un procent.</p>` : ''}`)
    + part('Civil', 1, `<ul class="cifre">${row('Runde de civil', c.civ)}${row('Acuzații nedrepte', c.wrong)}</ul>${meter('Victorii ca civil', c.wCiv, c.dCiv)}`)
    + part('Impostor', 2, `<ul class="cifre">${row('Runde de impostor', c.imp)}${row('Scăpări fără acuzație', c.escaped)}${row('Prins de masă', c.right)}${row('Victorii la ultima șansă', c.guess)}</ul>${meter('Victorii ca impostor', c.wImp, c.dImp)}`)
    + (c.tab ? part('Două tabere', 7, `<ul class="cifre">${row('Runde în două tabere', c.tab)}${c.vTab ? row('Tabăra nimerită întreagă', `${c.hTab} din ${c.vTab}`) : ''}</ul>${meter('Victorii cu tabăra', c.wTab, c.dTab)}${c.vTab ? '' : '<p class="mic">Cât de bine ghicește se adună numai cu „Arată cine pe cine a votat”.</p>'}`) : '')
    + part('Voturi', 6, c.votes || c.none ? `<ul class="cifre">${row('Nume votate', c.votes)}${row('Impostori găsiți', c.hits)}${row('Găsiți când masa i-a ratat', c.told)}${row('Abțineri', c.none)}</ul>${meter('Precizia voturilor', c.hits, c.votes)}<p class="mic">Numele și precizia se numără numai din rundele de civil.</p>` : `<p class="mic">Se adună numai cu vot secret și „Arată cine pe cine a votat”.</p>`)
    + part('Recorduri', 3, `<ul class="cifre">${row('Cea mai lungă serie de victorii', c.best)}${row('Seria de acum', c.streak)}${row('A început discuția', c.started)}${row('Persoana secretă', c.target)}${row('Runde-surpriză', c.special)}</ul>`)
    + part('Pe moduri', 0, modes);
  return `<header><h2 class="sr">Fișa jucătorului</h2></header>${card}${body}<div class="foot">${go('Înapoi', 'go:' + from)}</div>`;
}

export function club(state) {
  const { players: l, stats } = state, colors = accents(), played = l.some(p => stats.players[p.id]?.rounds);
  const who = `<ul class="galerie" aria-label="Fișele jucătorilor">${l.map(p => `<li><button data-do="profile:${p.id}">${onPodium(p, colors)}<b>${esc(p.name)}</b></button></li>`).join('')}</ul>`;
  const boards = BOARDS.map((b, i) => {
    const top = board(b, l, stats), value = ([, w, d]) => d ? `${pct(w, d)}<small>${w} din ${d}</small>` : `${w}<small>${w === 1 ? b.one : b.many}</small>`;
    return part(b.title, i, top.length ? `<ol class="podium">${top.map(e => `<li class="${e.place === 1 ? 'prim' : ''}"><button data-do="profile:${e.p.id}"><i>${e.place}</i>${figure(e.p.character, 'jos', '', 'mic')}<b>${esc(e.p.name)}</b><em>${value(e.x)}</em></button></li>`).join('')}</ol>` : `<p class="mic">${b.need ? `Cere minimum ${MIN_RATE} ${b.need}.` : 'Încă nimeni.'}</p>`);
  }).join('');
  return `<header><h2>Fișele găștii</h2><p>${count(l.length)}</p></header>${who}${played ? boards : '<div class="gol"><p class="q">Niciun record încă.</p><p>Jucați o rundă și începe întrecerea.</p></div>'}<div class="foot">${go('Înapoi', 'go:players')}${Object.keys(stats.players).length ? link('Șterge statisticile', 'ask:statistici') : ''}</div>`;
}
