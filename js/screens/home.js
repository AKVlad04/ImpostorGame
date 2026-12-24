// Ecranul de start. Primește starea, întoarce HTML; nu schimbă nimic și nu cunoaște rolurile.
import { ALERTS, HELPS, HOME_PODIUMS, MODES } from '../config.js';
import { esc } from '../dom.js';
import { count, minPlayers, missing, present } from '../players.js';
import { chaosOn, chosenCategories, impostorCount, usesCategories } from '../rules.js';
import { accents, btn, go, note, onPodium } from '../view.js';

const LOGO = new URL('../../assets/sigla.webp', import.meta.url).href;

export function home(state) {
  const { players, settings: s, ui } = state, p = present(players), more = p.length > HOME_PODIUMS, shown = more ? p.slice(0, HOME_PODIUMS - 1) : p, colors = accents(), cats = usesCategories(s.mode), few = missing(players, s.mode);
  // Sub minimum, locurile libere se văd, iar butonul mare duce la jucători.
  const free = few ? '<span class="om rest liber"><em>+</em><b>loc liber</b></span>'.repeat(minPlayers(s.mode) - p.length) : '';
  return `<h1 class="logo"><span class="wm" role="img" aria-label="Impostor"><img src="${LOGO}" alt="" width="1122" height="667"><i class="o1"></i><i class="o2"></i></span></h1>${few ? `<p class="lipsa">${players.length ? few : 'Toți știu cuvântul. Unul se preface. Găsiți-l. <b>Aveți nevoie de cel puțin 3 jucători.</b>'}</p>` : ''}
  <button class="crowd ${p.length <= 4 ? 'putini' : ''}" data-do="go:players"><span class="sr">Gașca: ${count(p.length)}.</span>${shown.map(q => `<span class="om"><span class="pod">${onPodium(q, colors)}</span><b>${esc(q.name)}</b></span>`).join('')}${more ? `<span class="om rest"><em>+${p.length - shown.length}</em><b>încă</b></span>` : ''}${free}</button>${note([ui.note || ALERTS[ui.alert] || (state.app.update ? 'Actualizare disponibilă.' : ''), state.app.update ? btn('Actualizează', 'update') : ''].filter(Boolean).join(' '))}
  <div class="hand"><button data-do="go:modes" class="h0"><small>Mod</small><b>${MODES[s.mode].name}</b>${s.mode === 'clasic' ? `<small>${HELPS[s.help].short}</small>` : ''}</button><button data-do="go:categories" class="h1" ${cats ? '' : 'disabled'}><small>Categorii</small><b class="n">${cats ? chosenCategories(state).length : '–'}</b></button><button data-do="go:settings" class="h2"><small>${s.mode === 'tabere' ? 'Tabere' : 'Impostori'}</small><b class="n">${s.mode === 'tabere' ? 2 : chaosOn(s, p.length) ? '?' : impostorCount(s.impostors, p.length)}</b></button></div>
  ${few ? go('Adaugă jucători', 'go:players', 'start') : go('Începe jocul', 'start', 'start')}<nav class="ends"><button data-do="go:help">Cum se joacă</button><button data-do="go:settings">Setări</button></nav>`;
}
