// Bucăți de HTML folosite de mai multe ecrane.
import { enc } from './characters/catalog.js';
import { esc, token } from './dom.js';
import { podium } from './players.js';

const svg = (d, w = 24) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  pencil: svg('<path fill="currentColor" d="M4 20v-5L15 4l5 5L9 20z"/>', 22), grip: svg('<path fill="currentColor" d="M12 2l5 6H7zM12 22l5-6H7zM4 11h16v2H4z"/>', 22),
  x: svg('<path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>'),
  dice: svg('<rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><g fill="currentColor"><circle cx="8" cy="8" r="1.9"/><circle cx="16" cy="16" r="1.9"/><circle cx="12" cy="12" r="1.9"/></g>'),
  back: svg('<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="M4 9h10a5.500 5.500 0 0 1 0 11H9M8 4.500 3.500 9 8 13.500"/>'),
  hat: svg('<path fill="currentColor" d="M7 4h10l.6 10H6.400zM2 16h20v3.200H2z"/>'),
};

// act = 'acțiune' sau 'acțiune:argument', din actions.js
export const btn = (text, act, cls = '', x = '') => `<button class="${cls}" data-do="${act}" ${x}>${text}</button>`;
export const go = (text, act, cls = '', x = '') => btn(text, act, 'go ' + cls, x);
export const link = (text, act, x = '') => btn(text, act, 'lk', x);
export const foot = (to = 'home', text = 'Gata') => `<div class="foot">${go(text, 'go:' + to)}</div>`;
export const note = text => `<p class="note" role="status">${text}</p>`;
export const quitButton = btn(ICONS.x, 'quit', 'x', 'aria-label="Ieși din rundă"');

export const byId = (state, id) => state.players.find(p => p.id === id);
export const nameOf = state => id => esc(byId(state, id)?.name ?? '');

// Figurina unui personaj. x: 'mic' (jumătate de rezoluție), 'b="formă:culoare"', 'g="s"', 'doar="corp"'…
export const figure = (character, s = 'jos', cls = '', x = '') => `<im-fig c="${enc(character)}" s="${s}" class="${cls}" ${/role=/.test(x) ? '' : 'aria-hidden="true"'} ${x}></im-fig>`;
export const accents = () => [0, 1, 2, 3].map(i => token('--a' + i));
export const onPodium = (p, colors) => figure(p.character, 'jos', '', `mic b="${podium(p.seat, colors)}"`);

// Semnele tipărite Bluff
const SIGNS = [
  '<circle cx="50" cy="50" r="42"/><path class="b" d="M50 8a42 42 0 0 1 0 84z"/>', '<path d="M12 90V50a38 38 0 0 1 76 0v40z"/><circle class="b" cx="50" cy="52" r="17"/>', '<path d="M50 8 94 88H6z"/><path class="b" d="M50 88V46l22 42z"/>', '<path d="M12 12h76v76H12z"/><path class="b" d="M12 88A76 76 0 0 1 88 12v76z"/>',
  '<circle cx="31" cy="31" r="24"/><circle cx="69" cy="69" r="24"/><circle class="b" cx="69" cy="31" r="24"/><circle class="b" cx="31" cy="69" r="24"/>', '<path d="M8 50h84a42 42 0 0 1-84 0z"/><path class="b" d="M8 46a21 21 0 0 1 42 0zM50 46a21 21 0 0 1 42 0z"/>', '<path d="M36 8h28v28h28v28H64v28H36V64H8V36h28z"/><circle class="b" cx="50" cy="50" r="15"/>', '<path d="M8 92A84 84 0 0 1 92 8v42a42 42 0 0 1-42 42z"/><circle class="b" cx="62" cy="62" r="14"/>'];
export const sign = (n, cls = '') => `<svg class="pc c${n % 4} ${cls}" viewBox="0 0 100 100" aria-hidden="true">${SIGNS[n % 8]}</svg>`;
// Jetonul din spatele figurinei: forma și culoarea vin din loc
const TOKENS = ['<circle cx="50" cy="50" r="46"/>', '<path d="M4 100V50a46 46 0 0 1 92 0v50z"/>', '<path d="M50 0 104 100H-4z"/>', '<path d="M0 100A100 100 0 0 1 100 0v100z"/>', '<path d="M0 0h50a50 50 0 0 1 50 50v50H50A50 50 0 0 1 0 50z"/>', '<path d="M0 50h100v50H0zM25 0h50v50H25z"/>'];
export const chip = (p, s = 'jos', cls = '', x = 'mic') => `<span class="jeton k${p.seat % 4} ${cls}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${TOKENS[(p.seat * 5 + (p.seat >> 2)) % 6]}</svg>${figure(p.character, s, '', x)}</span>`;

// Toți impostorii unei runde, cu numele sub ei: 2 și 4 pe câte două coloane, 3 și 5 pe câte trei. tag(id) = eticheta de lângă nume
export const team = (state, ids, s, x = '', tag = () => '') => `<div class="ipo" style="--c:${ids.length % 2 ? 3 : 2};--r:${ids.length > 3 ? 2 : 1}">${ids.map(id => `<span>${figure(byId(state, id).character, s, 'iese', x)}<b>${nameOf(state)(id)}${tag(id)}</b></span>`).join('')}</div>`;

// Grila de jucători: la „Alt jucător” (acțiune) și la acuzație (alegere)
// --l = cea mai lungă bucată dintre spații și cratime: din ea scade scrisul, ca numele să nu se rupă la mijloc
export const piece = name => Math.max(...name.split(/[\s-]/).map(w => w.length)) + 1;
export const seats = (state, ids, at, group = '', role = 'radiogroup', tag = () => '') => `<div class="seats ${ids.length > 9 ? 'many' : ''}" ${group ? `role="${role}" aria-label="${group}"` : ''}>${ids.map(id => `<button ${at(id)}>${figure(byId(state, id).character, 'jos', '', 'mic')}<b style="--l:${piece(byId(state, id).name)}">${nameOf(state)(id)}</b>${tag(id)}</button>`).join('')}</div>`;
