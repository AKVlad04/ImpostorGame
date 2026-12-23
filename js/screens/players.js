// Gașca: adăugare, nume, ordine, prezență.
import { esc } from '../dom.js';
import { count, missing, present } from '../players.js';
import { ICONS, figure, foot, sign } from '../view.js';

const row = (p, i, all, editing) => `<li data-key="${p.id}" data-row="1" class="k${p.seat % 4} ${p.present ? '' : 'off'}">${editing === p.id
  ? `<form class="edit" data-form="rename"><input data-edit name="name" value="${esc(p.name)}" aria-label="Nume" autocomplete="off" enterkeyhint="done"><button>Salvează</button><div><button type="button" data-do="profile:${p.id}">Fișa</button><button type="button" data-do="up:${p.id}" ${i ? '' : 'disabled'}>Mai sus</button><button type="button" data-do="down:${p.id}" ${i < all.length - 1 ? '' : 'disabled'}>Mai jos</button><button type="button" data-do="remove:${p.id}">Scoate</button></div></form>`
  : `<button class="pk" data-do="look:${p.id}" aria-label="Schimbă personajul lui ${esc(p.name)}">${figure(p.character, 'jos', '', 'mic')}</button><button class="who" aria-pressed="${p.present}" data-do="present:${p.id}">${esc(p.name)}${p.present ? '' : '<small>nu e azi</small>'}</button><button class="ic" data-do="edit:${p.id}" aria-label="Modifică numele: ${esc(p.name)}">${ICONS.pencil}</button><button class="ic" data-drag="${p.id}" aria-label="Mută ${esc(p.name)} (săgeți sus și jos)">${ICONS.grip}</button>`}</li>`;

export function players({ players: l, ui, settings: s }) {
  const few = l.length ? missing(l, s.mode) : 'Trebuie cel puțin 3 jucători.';
  return `<header><h2>Gașca</h2><p>${count(present(l).length)}</p></header>
  <form class="add" data-form="add"><input name="name" aria-label="Nume nou" placeholder="Cine a mai venit?" autocomplete="off" enterkeyhint="done"><button>Adaugă</button></form>
  <p class="note" role="status">${esc(ui.note) || few}${ui.removed ? ` ${esc(ui.removed.player.name)} a ieșit din listă. <button data-do="undo">Adu înapoi</button>` : ''}</p>
  ${l.length ? `<button class="spre" data-do="go:club">${sign(4)}Fișe și clasamente</button>` : ''}<ul class="crew">${l.map((p, i) => row(p, i, l, ui.editing)).join('')}</ul>${foot()}`;
}
