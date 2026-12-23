// Editorul de personaj. Lucrează pe o ciornă (ui.draft): „Renunță” nu atinge personajul jucătorului.
import { CAT, enc, label } from '../characters/catalog.js';
import { esc } from '../dom.js';
import { ICONS, btn, byId, figure } from '../view.js';

const TABS = ['hat', 'body', 'color', 'eyes', 'hair', 'glasses', 'neck', 'acc', 'nose'];

export function look(state) {
  const { ch, tab: t, id, note, up } = state.ui.draft, name = esc(byId(state, id).name), c = CAT[t];
  const tint = enc({ color: ch.color, hairColor: ch.hairColor }); // miniaturile depind numai de culori, deci nu se redesenează la fiecare alegere
  const cell = (k, v, text, inner) => `<button role="radio" data-key="${k}-${v || 'nimic'}" class="it" aria-checked="${ch[k] === v}" data-do="edSet:${k}=${v}">${inner}<span>${text}</span></button>`;
  const items = (c.none ? cell(t, '', c.none, '<em class="gol"></em>') : '') + c.items.map(([v, text, hex]) => cell(t, v, text, hex ? `<em style="--c:${hex}"></em>` : `<im-fig p="${t}:${v}" c="${tint}" aria-hidden="true"></im-fig>`)).join('');
  return `<div class="ed"><div class="ed-top"><h2>${name}</h2>${btn('Renunță', 'edCancel', 'lk')}</div>
  <div class="ed-stage"><div class="ed-fig">${figure(ch, up ? 'ochi' : 'jos', '', `role="img" aria-label="${name}: ${label('hat', ch.hat)}, ${label('body', ch.body)}, ${label('color', ch.color)}"`)}</div>
    <div class="ed-act"><button data-do="edRandom">${ICONS.dice}<span>Amestecă</span></button><button data-do="edUp" aria-pressed="${up}">${ICONS.hat}<span>${up ? 'Pune pălăria' : 'Vezi ochii'}</span></button><button data-do="edReset">${ICONS.back}<span>Ca la început</span></button></div></div>
  <p class="note ed-note" role="status">${esc(note)}</p>
  <div class="ed-tabs" role="tablist" aria-label="Ce schimbi">${TABS.map(k => `<button role="tab" data-key="${k}" aria-selected="${k === t}" data-do="edTab:${k}">${CAT[k].name}</button>`).join('')}</div>
  ${t === 'hair' ? `<div class="ed-hc" data-key="culoarea-barbii" role="radiogroup" aria-label="Culoarea bărbii">${CAT.hairColor.items.map(([v, text, hex]) => `<button role="radio" aria-checked="${ch.hairColor === v}" aria-label="${text}" data-do="edSet:hairColor=${v}"><em style="--c:${hex}"></em></button>`).join('')}</div>` : ''}
  <div class="ed-items ${t === 'hat' || t === 'color' ? 'r2' : ''}" data-key="piese" role="radiogroup" aria-label="${c.name}">${items}</div>
  <div class="foot" data-key="jos"><button class="go" data-do="edSave">Salvează</button></div></div>`;
}
