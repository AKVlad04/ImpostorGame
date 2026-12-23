// Mod, categorii, categorie proprie, setări, reguli.
import { ALERTS, APP_VERSION, HELPS, MAX_RATE, MIN_PLAYERS, MODES, OFTEN, TIMERS } from '../config.js';
import { esc } from '../dom.js';
import { wordKey } from '../history.js';
import { count, pairCountText, present, wordCount } from '../players.js';
import { RETRY_FROM, chaosOn, chosenCategories, impostorCount, maxImpostors, strangers, surpriseKinds, visibleCategories } from '../rules.js';
import { list } from '../round.js';
import { ICONS, foot, go, link, note, sign } from '../view.js';

const PLANNED = [['Răsturnare de situație', 'După primul tur, o carte schimbă regula.'], ['Trei indicii, unul minte', 'Civilii știu care e fals.'], ['Misiuni secrete', 'Fiecare are ceva de făcut pe ascuns.']];
const RULES = ['Telefonul trece pe la fiecare. Ții apăsat, îți vezi cuvântul, ridici degetul.', 'Pe rând, spuneți câte un indiciu. Prea clar îl ajută pe impostor. Prea vag te face suspect.', 'Acuzați câți impostori sunt, o singură dată pe rundă. Dacă scapă măcar unul, câștigă toți impostorii.', 'I-ați găsit pe toți? Mai au o șansă, împreună: dacă ghicesc cuvântul, câștigă.'];

const RULES_OTHER = ['Telefonul trece pe la fiecare. Ții apăsat, îți vezi cuvântul, ridici degetul. Aproape toți au același cuvânt; câțiva, unul apropiat.', 'Pe rând, spuneți câte un indiciu. Nimeni nu știe dacă are cuvântul celorlalți, nici măcar tu.', 'Acuzați câți au alt cuvânt, o singură dată pe rundă. Dacă scapă măcar unul, câștigă ei.', 'I-ați găsit pe toți? Mai au o șansă, împreună: dacă ghicesc cuvântul celorlalți, câștigă.'];
const RULES_US = ['Telefonul trece pe la fiecare. Secretul e cineva de la masă, dar niciodată un impostor. Toți ceilalți îi văd numele; impostorii, nu.', 'Pe rând, descrieți persoana, fără s-o numiți. Dacă ești chiar tu, vorbește ca despre altcineva.', RULES[2], 'I-ați găsit pe toți? Mai au o șansă, împreună: dacă ghicesc despre cine vorbeați, câștigă.'];
const RULES_ANY = ['Jocul alege un mod la fiecare rundă: Clasic, Cuvânt diferit sau, de la 5 jucători, Unul dintre noi. Vă spune care, înainte de prima carte.', 'Fiecare își vede secretul, apoi spuneți pe rând câte un indiciu.', RULES[2], 'I-ați găsit pe toți? Mai au o șansă, împreună: dacă ghicesc secretul, câștigă.'];
const RULES_FOR = { diferit: RULES_OTHER, unul: RULES_US, surprinde: RULES_ANY };

// Categoriile grupului nu au indicii scrise: se spune la alegere, nu abia pe cartea impostorului.
const noHints = ({ settings: s, custom }) => s.mode === 'clasic' && s.help === 'indiciu' && custom.some(c => s.categories.includes(c.id)) ? '<p class="fara">Categoriile voastre n-au indicii scrise. La ele, impostorul vede numai categoria.</p>' : '';

// La „Cuvânt diferit” se joacă numai cu perechi scrise dinainte: se spune ce categorii nu intră și când nu rămâne niciuna.
function noPairs(state) {
  if (state.settings.mode !== 'diferit' || !Object.keys(state.pairCount).length) return ''; const l = chosenCategories(state), empty = l.filter(c => !state.pairCount[c.id]);
  return !l.length || !empty.length ? '' : `<p class="fara">${empty.length === l.length ? 'Categoriile alese n-au perechi de cuvinte. Alegeți și una cu perechi, ca să puteți juca „Cuvânt diferit”.' : 'Categoriile voastre n-au perechi, deci nu intră în „Cuvânt diferit”.'}</p>`;
}

export const modes = ({ settings: s, ui, soon, custom }) => `<header><h2>Alege cartea</h2></header>${note(esc(ui.note))}<div class="deck" role="radiogroup" aria-label="Mod de joc">${Object.entries(MODES).map(([k, m], i) => `<div data-key="${k}" class="cd k${[1, 0, 2, 3][i]} ${s.mode === k ? 'on' : ''}"><button role="radio" aria-checked="${s.mode === k}" data-do="mode:${k}" ${soon.includes(k) ? 'disabled' : ''}><span><b>${m.name}</b>${soon.includes(k) ? 'În curând.' : m.line}</span>${sign([1, 4, 6, 2][i])}</button>${k === 'clasic' ? `<div class="in" ${s.mode === k ? '' : 'hidden'}><p>Impostorul vede:</p><div class="opts" role="radiogroup" aria-label="Ce vede impostorul">${Object.entries(HELPS).map(([h, v]) => `<button role="radio" aria-checked="${s.help === h}" data-do="help:${h}">${v.name}</button>`).join('')}</div>${noHints({ settings: s, custom })}</div>` : ''}</div>`).join('')}</div>
  <button class="lk left" data-do="fold:experiments" aria-expanded="${ui.experiments}">Mai coacem câteva moduri</button><ul class="exp" ${ui.experiments ? '' : 'hidden'}>${PLANNED.map(([n, l]) => `<li><b>${n}</b> ${l}</li>`).join('')}</ul>${foot()}`;

export function categories(state) {
  const tile = (c, i) => `<button ${c.own ? '' : `data-key="${c.id}"`} class="k${(i * 3 + (i >> 1)) % 3}" aria-pressed="${s.categories.includes(c.id)}" data-do="cat:${c.id}">${c.own ? '' : sign(i + 1)}<span>${esc(c.name)}${paired ? `<small>${pairCountText(state.pairCount[c.id])}</small>` : ''}</span></button>`;
  const own = (c, i) => `<div data-key="${c.id}" class="al">${tile(c, i)}<button class="ic" data-do="editCat:${c.id}" aria-label="Modifică categoria ${esc(c.name)}">${ICONS.pencil}</button></div>`; // creionul stă în locul semnului
  const { settings: s, ui } = state, paired = s.mode === 'diferit' && Object.keys(state.pairCount).length > 0, v = visibleCategories(state), all = v.every(c => s.categories.includes(c.id));
  return `<header><h2>Categorii</h2><p>${chosenCategories(state).length} alese</p></header>${note(esc(ui.note))}${noHints(state)}${noPairs(state)}
  <div class="filters"><button aria-pressed="true" disabled>Normal</button><button aria-pressed="${s.m16}" data-do="toggle:m16">16+</button><button aria-pressed="${s.m18}" data-do="toggle:m18">18+</button><button class="all" data-do="allCats">${all ? 'Niciuna' : 'Toate'}</button></div>
  <div class="tiles">${v.map((c, i) => (c.own ? own : tile)(c, i)).join('')}<button data-key="new" class="new" data-do="go:custom"><span>Faceți una a voastră</span></button></div>${foot()}`;
}

export const custom = ({ ui }) => ui.draft ? edit(ui) : `<header><h2>Categoria voastră</h2><p>Rămâne doar pe telefonul acesta.</p></header><form class="own" data-form="custom"><label>Cum îi zice?<input name="name" autocomplete="off" placeholder="Vama 2024"></label><label>Cuvinte, câte unul pe rând<textarea name="words" rows="5" placeholder="cortul lui Vlad"></textarea></label>${note(esc(ui.note))}<button class="go">Adaugă categoria</button></form>${link('Înapoi la categorii', 'go:categories')}`;

const edit = ({ draft: d, note: n }) => `<header><h2>Categoria voastră</h2></header><form class="own" data-form="custom"><label>Cum îi zice?<input name="name" autocomplete="off" value="${esc(d.name)}"></label><label>Cuvinte, câte unul pe rând<textarea name="words" rows="9">\n${esc(d.text)}</textarea></label>${note(esc(n))}<button class="go">Salvează</button></form><div class="under">${link('Renunță', 'cancelCat')}${link('Șterge categoria', 'ask:categorie')}</div>`;

const toggle = (key, on, text, small = '', off = false) => `<button class="sw" role="switch" aria-checked="${on}" data-do="toggle:${key}" ${off ? 'disabled' : ''}><span>${text}${small ? `<small>${small}</small>` : ''}</span><i></i></button>`;
const KINDS = { toti: '„Toți sunt impostori”', nimeni: '„Nimeni nu e impostor”', indicii: 'indicii contradictorii' };
// Cât de des vin surprizele și care se potrivesc cu setările de acum
function often(s, kinds) {
  return `<div class="num des"><div role="radiogroup" aria-label="Cât de des vin surprizele">${Object.entries(OFTEN).map(([k, { name, p }]) => `<button role="radio" aria-checked="${s.often === k}" data-do="often:${k}">${name}<small>${p ?? s.rate}%</small></button>`).join('')}</div>${s.often === 'alt' ? `<label>Cam ${s.rate} din 100 de runde<input type="range" min="1" max="${MAX_RATE}" value="${s.rate}" data-set="rate"></label>${s.rate > 20 ? '<p class="fara">Peste 20%, surprizele se ghicesc ușor.</p>' : ''}` : ''}
  <p class="fara">${kinds.length ? `Acum pot ieși: ${list(kinds.map(k => KINDS[k]))}.` : 'Cu setările de acum nu se potrivește nicio surpriză: toate rundele sunt normale.'}${kinds.includes('indicii') ? '' : ' Indiciile contradictorii cer Clasic, ajutorul „Un indiciu”, o categorie a jocului și cel puțin 2 impostori.'}</p></div>`;
}
// Aplicația: instalarea, starea offline, versiunea. Niciuna nu apare în altă parte.
const OFFLINE = { gata: 'Pregătit pentru offline.', pregatire: 'Se pregătește pentru offline…', lipsa: 'Încă nu merge fără internet. Lăsați jocul deschis puțin, cu internet.' };
const IPHONE = ['În Safari, atingeți Distribuie (pătratul cu săgeată). Dacă nu îl vedeți, e în meniul cu trei puncte.', 'Alegeți „Adaugă la ecranul principal” (Add to Home Screen). Dacă apare „Deschideți ca aplicație web” (Open as Web App), lăsați opțiunea pornită, apoi atingeți „Adaugă”.', 'Deschideți o dată jocul de pe ecranul principal, cu internet, până scrie aici „Pregătit pentru offline”.'];
const application = ({ app, ui }) => `<section class="apl" aria-label="Aplicația"><p>${OFFLINE[app.offline] ? OFFLINE[app.offline] + '<br>' : ''}Versiunea ${APP_VERSION}${app.build ? ` (${app.build})` : ''}</p>${app.install ? link('Instalează jocul', 'install', app.install === 'ios' ? `aria-expanded="${ui.install}"` : '') : ''}${app.install === 'ios' && ui.install ? `<ol>${IPHONE.map(t => `<li>${t}</li>`).join('')}</ol><p>Pe iPhone, jocul instalat are gașca și setările lui: cele din Safari nu se mută acolo.</p>` : ''}</section>`;

export function settings(state) {
  const { soon, players, settings: s, saving, scores, ui } = state;
  const n = present(players).length, k = impostorCount(s.impostors, n), one = maxImpostors(n) < 2, chaos = chaosOn(s, n), why = strangers(s, n) || (s.mode === 'surprinde' ? 'În afară de „Cuvânt diferit”.' : 'Fiecare îi vede pe ceilalți pe cartea lui.'), kinds = surpriseKinds(state, n, s.mode === 'surprinde' ? 'clasic' : s.mode, chaos ? maxImpostors(n) : k), later = key => soon.includes(key) ? 'În curând' : '';
  return `<header><h2>Setări</h2></header><div class="num"><p>Impostori<small>${n < MIN_PLAYERS ? `Se joacă de la ${MIN_PLAYERS} jucători în sus.` : chaos ? 'Câți sunt, aflați abia la vot.' : s.surprises && kinds.some(x => x !== 'indicii') ? 'De obicei. O surpriză schimbă numărul.' : s.impostors ? 'Așa ați ales voi.' : 'Potrivit pentru ' + count(n) + '.'}</small></p><div role="radiogroup" aria-label="Număr de impostori">${Array.from({ length: maxImpostors(n) }, (_, i) => `<button role="radio" aria-checked="${!chaos && k === i + 1}" data-do="impostors:${i + 1}">${i + 1}</button>`).join('')}</div></div>
  <div class="sws">${toggle('chaos', s.chaos, 'Haos', later('chaos') || (one ? 'De la 5 jucători: acum poate fi doar un impostor.' : 'Număr secret de impostori'), one || !!later('chaos'))}${toggle('surprises', s.surprises, 'Runde-surpriză', later('surprises') || 'Rolurile sau indiciile ies altfel. Aflați abia la final.', !!later('surprises'))}${s.surprises ? often(s, kinds) : ''}${toggle('score', s.score, 'Scorul serii')}</div>
  <div class="num"><p>Cronometru</p><div role="radiogroup" aria-label="Cronometru">${TIMERS.map(t => `<button role="radio" aria-checked="${s.timer === t}" data-do="timer:${t}">${t ? t + ' min' : 'fără'}</button>`).join('')}</div></div>
  <div class="num"><p>Votul</p><div role="radiogroup" aria-label="Votul">${[['masa', 'La masă'], ['secret', 'Vot secret']].map(([v, t]) => `<button role="radio" aria-checked="${s.secret === (v === 'secret')}" data-do="ballot:${v}">${t}</button>`).join('')}</div>${s.secret ? `<p class="fara">Telefonul trece pe la fiecare și numără voturile.${n > 10 ? ` La ${count(n)} durează câteva minute.` : ''}</p>` : ''}</div>${s.secret ? `<div class="sws">${toggle('named', s.named, 'Arată cine pe cine a votat', 'Numai după verdict. Se anunță înainte de vot.')}</div>` : ''}
  <button class="lk left" data-do="fold:advanced" aria-expanded="${ui.advanced}">Mai multe</button><div class="sws" ${ui.advanced ? '' : 'hidden'}>${toggle('know', s.know, 'Impostorii se cunosc', why)}${toggle('retry', s.retry, 'A doua acuzație', !chaos && k < RETRY_FROM ? `De la ${RETRY_FROM} impostori în sus.` : 'Dacă greșiți, schimbați o dată numele greșite.' + (chaos ? ` Când sunt cel puțin ${RETRY_FROM} impostori.` : ''))}${toggle('tap', s.tap, 'Atinge în loc să ții apăsat')}${toggle('reduced', s.reduced, 'Mișcare redusă')}</div><div class="date" ${ui.advanced ? '' : 'hidden'}><p>${ALERTS[saving] || 'Gașca, personajele și setările se țin minte pe telefonul acesta.'}</p>${Object.keys(scores).length ? link('Ia scorul de la zero', 'ask:scor') + '<br>' : ''}${link('Șterge datele jocului', 'go:wipe')}${application(state)}</div>${foot()}`;
}

// Întrebarea dinaintea oricărei ștergeri: [titlu, ce dispare, butonul care păstrează, legătura care șterge]
const ASKS = {
  tot: () => ['Ștergem tot?', 'Gașca, personajele, categoriile voastre, scorul și setările dispar de pe telefon. Nu se pot aduce înapoi.', go('Păstrează tot', 'go:settings'), link('Șterge tot', 'wipe')],
  scor: () => ['Luăm scorul de la zero?', 'Punctele din seara asta dispar. Gașca și personajele rămân.', go('Păstrează scorul', 'unask'), link('Ia-o de la zero', 'resetScore')],
  jucator: (c, w, name) => [`Scoatem pe ${esc(name)}?`, 'Se șterg și statisticile adunate.', go('Păstrează', 'unask'), link('Scoate jucătorul', 'removeSure')],
  statistici: () => ['Ștergem statisticile?', 'Toate fișele și clasamentele pornesc de la zero. Gașca, personajele și scorul serii rămân.', go('Păstrează statisticile', 'unask'), link('Șterge statisticile', 'resetStats')],
  categorie: (c) => ['Ștergem categoria?', `„${esc(c.name)}” dispare de pe telefon, cu tot cu ${wordCount(c.words.length)}. Nu se poate aduce înapoi.`, go('Păstrează categoria', 'unask'), link('Șterge categoria', 'removeCat')],
  cuvinte(c, words) { const keys = new Set(words.map(wordKey)), gone = c.words.filter(w => !keys.has(wordKey(w))), text = [...gone.join(', ')]; return [`Scoatem ${wordCount(gone.length)}?`, `Nu mai sunt în listă: ${esc(text.slice(0, 90).join(''))}${text.length > 90 ? '…' : '.'}`, go('Înapoi la listă', 'unask'), link('Scoate și salvează', 'saveCat')]; },
};
export function wipe({ ui, custom, players }) {
  const [title, text, keep, lose] = ASKS[ui.ask?.what || 'tot'](custom.find(c => c.id === ui.draft?.id), ui.draft?.words, players.find(p => p.id === ui.ask?.id)?.name);
  return `<div class="afis">${sign(3, 'uriasa')}</div><div class="to"><h2 class="q">${title}</h2><p>${text}</p></div><div class="end">${keep}${lose}</div>`;
}

export const help = ({ settings: s }) => `<header><h2>Cum se joacă</h2>${s.mode === 'clasic' ? '' : `<p>${MODES[s.mode].name}</p>`}</header><ol class="rules">${(RULES_FOR[s.mode] || RULES).concat(s.secret ? 'Votul e secret: telefonul trece pe la fiecare. La egalitate votați încă o dată, numai între cei egali; apoi decid sorții.' : [], s.retry ? `A doua acuzație: de la ${RETRY_FROM} impostori, dacă greșiți, schimbați o dată numele greșite. Victoria de atunci aduce un singur punct.` : [], s.surprises ? 'Runde-surpriză: uneori rolurile sau indiciile ies altfel. Dacă bănuiți asta, la vot puteți spune „Toți” sau „Nimeni”, când se potrivește.' : []).map((r, i) => `<li>${sign([3, 5, 2, 0, 6, 1, 4][i])}<p>${r}</p></li>`).join('')}</ol>${foot('home', 'Hai să jucăm')}`;
