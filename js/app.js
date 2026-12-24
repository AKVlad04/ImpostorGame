// Aplicația: leagă starea, ecranele, atingerile, tastatura și butonul „înapoi” al telefonului.
import './characters/element.js';
import { warm } from './assets.js';
import { createActions, createForms } from './actions.js';
import { enc } from './characters/catalog.js';
import { figure as draw } from './characters/render.js';
import { center, fit, morph } from './dom.js';
import { startDrag } from './drag.js';
import { confirm, resumeAt, secretFor, waiting } from './round.js';
import { home } from './screens/home.js';
import { look } from './screens/look.js';
import { players } from './screens/players.js';
import { reveal, startHold } from './screens/reveal.js';
import { accuse, discuss, guess, handoff, pick, quit, results, scores, startClock, twist } from './screens/round.js';
import * as teams from './screens/teams.js';
import { ballot, tally, vote, votes } from './screens/vote.js';
import { club, profile } from './screens/stats.js';
import { createSound } from './sound.js';
import { ROUND_TTL } from './storage.js';
import { categories, custom, help, modes, settings, wipe } from './screens/setup.js';
import { createStore, initialState } from './state.js';

const either = (a, b) => s => (s.round.mode === 'tabere' ? a : b)(s); // „Două tabere” are buletin, final și alegeri cu alt înțeles
const SCREENS = { home, players, club, profile, look, modes, categories, custom, settings, wipe, help, handoff, pick, reveal, twist, discuss, vote, ballot: either(teams.ballot, ballot), tally, accuse, guess, results: either(teams.results, results), votes: either(teams.votes, votes), scores, quit };
const DEPTH = { home: 0, players: 1, club: 2, profile: 3, modes: 1, categories: 1, settings: 1, help: 1, custom: 2, look: 2, wipe: 14, handoff: 5, pick: 6, reveal: 7, twist: 7.5, discuss: 8, vote: 8.2, ballot: 8.4, tally: 8.6, accuse: 9, guess: 10, results: 11, votes: 12, scores: 12, quit: 13 }; // sensul tranziției
const SLIDE = 340, DOUBLE_TAP = 220; // ms
// Sunetul fiecărei atingeri; restul fac „clic”. mark e mut: câte bifări se aud ar spune ceva despre un vot secret. Ecranele din CUE sună la sosire, la fel oricare ar fi rezultatul.
const SOUND = { mark: '', edTab: 'alege', edSet: 'accesoriu', edRandom: 'accesoriu', edReset: 'accesoriu', edUp: 'palarie', cast: 'vot', accuse: 'vot', ...Object.fromEntries(['mode', 'help', 'often', 'timer', 'ballot', 'impostors', 'cat', 'allCats', 'toggle', 'present', 'sel', 'turn'].map(k => [k, 'alege'])) }, CUE = { twist: 'rasturnare', results: 'verdict' };

// engine = motorul de joc (engine/index.js): { deal(state) → { round, history… } sau null, points(runda) → { id: puncte }, soon = ce nu are încă }.
// storage = salvarea pe telefon (storage.js). Se citește înainte de primul ecran, deci gașca goală nu apare nicio clipă.
export async function createApp(app, { state = initialState(), engine, storage = null, pwa = null } = {}) {
  warm(); const phone = matchMedia('(prefers-reduced-motion: reduce)').matches, own = s => ({ ...s, settings: { ...s.settings, reduced: s.settings.reduced ?? phone } }); // mișcarea redusă a telefonului, până se alege altceva din setări
  const kept = storage?.load(phone, state.players) || {}, blocked = s => s === 'nou' || s === 'refuzat';
  state = own({ ...state, ...kept.data, ...kept.tonight, stats: kept.stats || state.stats, soon: engine.soon || [], pairCount: engine.pairCount || {}, saving: blocked(kept.status) ? kept.status : '' }); state = { ...state, ui: { ...state.ui, alert: kept.status || '' } };
  state.nextSeat = Math.max(state.nextSeat, ...Object.keys(state.stats.players).map(id => +id.slice(1))); // un id cu statistici nu se mai dă altcuiva, nici dacă gașca nu s-a putut citi
  if (state.round) state = { ...state, screen: 'quit', ui: { ...state.ui, back: resumeAt(state.round), resumed: true } }; // întâi întrebarea, niciodată direct dezvăluirea
  storage?.start(state); // ce tocmai s-a citit nu se scrie la loc
  const store = createStore(state), sound = createSound(() => store.get().settings), root = document.documentElement, scrolls = {}, opener = {};
  let shown = null, stop = () => {}, shownAt = -DOUBLE_TAP, instant = false, guarded = false, cued = false;

  function build(s) {
    const el = document.createElement('section'); el.dataset.screen = s.screen; el.className = 'scr s-' + s.screen; el.tabIndex = -1;
    morph(el, SCREENS[s.screen](s)); el.setAttribute('aria-label', el.querySelector('h1 [aria-label]')?.getAttribute('aria-label') || el.querySelector('h1,h2')?.textContent || ''); return el;
  }
  function render(s) {
    root.classList.toggle('reduced', s.settings.reduced);
    if (shown && shown.dataset.screen === s.screen) { if (s.screen !== 'reveal') { morph(shown, SCREENS[s.screen](s)); fit(shown); } return; } // dezvăluirea se conduce singură (startHold)
    const old = shown, from = old?.dataset.screen, back = old && DEPTH[s.screen] < DEPTH[from];
    stop(); app.querySelectorAll('.leave').forEach(x => x.remove());
    app.dataset.dir = back ? 'back' : 'fwd'; app.dataset.from = from || '';
    if (old) scrolls[from] = old.scrollTop;
    const next = shown = build(s);
    if (old) {
      if (from === 'ballot') old.remove(); // alegerile nu mai stau pe ecran nici cât o tranziție
      if (instant || s.settings.reduced) old.remove();
      else { old.classList.remove('enter'); old.classList.add('leave'); old.inert = true; next.classList.add('enter'); setTimeout(() => old.remove(), SLIDE); setTimeout(() => next.classList.remove('enter'), 1200); } // cele mai lungi sosiri, pe rând, țin peste o secundă
    }
    if (CUE[s.screen] && !['votes', 'scores', 'quit', undefined].includes(from)) { cued = true; sound.play(CUE[s.screen]); }
    app.append(next); fit(next); center(next); if (back) next.scrollTop = scrolls[s.screen] || 0;
    if (old) { const b = back && opener[s.screen] && next.querySelector(`[data-do="${CSS.escape(opener[s.screen])}"]`); (b || next).focus({ preventScroll: true }); } // la întoarcere, focusul revine pe butonul de unde s-a plecat
    shownAt = performance.now(); stop = mount(s, next); guard(s);
  }
  // Ce trăiește numai cât se vede un ecran: ținerea apăsată, cronometrul.
  function mount(s, el) {
    const r = s.round;
    if (s.screen === 'discuss') return startClock(el, r.timerEnd, () => sound.play('timp'));
    if (s.screen === 'ballot') { // la plecarea din joc, buletinul neconfirmat se golește și telefonul revine la predare
      const off = new AbortController(), hide = () => { instant = true; store.go('vote'); instant = false; };
      for (const [t, e] of [[window, 'blur'], [window, 'pagehide'], [document, 'visibilitychange']]) t.addEventListener(e, () => { if (e !== 'visibilitychange' || document.hidden) hide(); }, { signal: off.signal }); return () => off.abort();
    }
    if (s.screen !== 'reveal') return () => {};
    const id = r.turn, next = waiting(r).find(x => x !== id), ch = next && store.get().players.find(p => p.id === next).character;
    if (ch) for (const kind of ['jos', 'hat']) draw(enc(ch), kind, 1).catch(() => {}); // figurina următorului se desenează din timp, ca predarea să nu apară goală
    return startHold(el, {
      tap: s.settings.tap, seen: r.seen[id] || 0, secret: () => secretFor(r, id, x => store.get().players.find(p => p.id === x).name),
      onShow: () => sound.play('carte'),
      onSeen: ms => { r.seen[id] = ms; keep(); }, // un contor, nu o schimbare de ecran
      onDone: () => { const [round, to] = confirm(store.get().round); to === 'discuss' ? actions.discuss(round) : store.go(to, { round }); },
      onBackground: () => { instant = true; store.go('handoff'); instant = false; },
    });
  }

  // ---------- salvarea ----------
  function keep() {
    const saving = storage?.save(store.get()) || ''; if (saving !== store.get().saving) store.set({ saving, ui: { ...store.get().ui, alert: saving } });
  }
  function wipe() {
    const { screen, ui, soon, app, ...empty } = own(initialState()), done = !storage || storage.clear(empty); store.go('home', done ? empty : {}, { alert: done ? 'sters' : 'nesters', advanced: false });
  }

  // ---------- „înapoi” al telefonului ----------
  // O singură intrare în istoric cât nu suntem acasă; la „înapoi” urcăm un ecran și o punem la loc.
  const BACK = { players: 'go:home', club: 'go:players', profile: s => 'go:' + s.ui.from, look: 'edCancel', modes: 'go:home', categories: 'go:home', custom: 'cancelCat', settings: 'go:home', wipe: 'unask', help: 'go:home', handoff: 'quit', reveal: 'quit', twist: 'quit', discuss: 'quit', vote: 'quit', ballot: 'unbooth', tally: 'quit', votes: 'go:results', guess: 'quit', accuse: 'go:discuss', results: 'go:home', quit: 'stay', pick: s => 'go:' + (s.ui.pickFor === 'forgot' ? 'discuss' : 'handoff'), scores: s => 'go:' + (s.round ? 'results' : 'home') };
  const guard = s => { if (s.screen !== 'home' && !guarded) { history.pushState({ impostor: 1 }, ''); guarded = true; } };
  addEventListener('popstate', e => {
    if (!guarded) return; guarded = false; const s = store.get(), b = BACK[s.screen];
    if (!b) return history.back(); // acasă: gestul iese din joc, ca de obicei
    instant = e.hasUAVisualTransition === true; run(typeof b === 'function' ? b(s) : b); instant = false; guard(store.get());
  });
  addEventListener('beforeunload', e => { const s = store.get(); if (s.round && !s.round.outcome) e.preventDefault(); }); // o reîncărcare din greșeală ar pierde rolurile; Safari pe iPhone ignoră asta

  // ---------- atingeri, formulare, tastatură ----------
  const query = q => shown.querySelector(q), actions = createActions(store, { engine, pwa, query, center: () => center(shown), wipe }), forms = createForms(store, { query });
  function run(command) {
    const c = command.indexOf(':'), name = c < 0 ? command : command.slice(0, c);
    if (store.get().ui.removed && name !== 'undo' && name !== 'remove') store.ui({ removed: null });
    actions[name](c < 0 ? undefined : command.slice(c + 1));
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b || b.disabled || !shown.contains(b)) return;
    if (performance.now() - shownAt < DOUBLE_TAP) return; // a doua atingere a unui dublu-tap nu trece pe ecranul nou
    const act = b.dataset.do, name = act.split(':')[0]; opener[store.get().screen] = act; cued = false; run(act); if (!cued) sound.play(SOUND[name] ?? 'clic');
    if (name === 'tour') shownAt = performance.now(); // același ecran, alt buton în același loc: și aici se oprește a doua atingere
  });
  document.addEventListener('input', e => { if (shown.contains(e.target) && e.target.dataset.set) actions[e.target.dataset.set](e.target.value); });
  document.addEventListener('change', e => { if (e.target.dataset.set === 'volume') sound.play('alege'); }); // cum se aude noul volum
  document.addEventListener('submit', e => { e.preventDefault(); if (shown.contains(e.target)) { forms[e.target.dataset.form](e.target); sound.play('clic'); } });
  document.addEventListener('keydown', e => {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key], id = e.target.dataset?.drag; if (!step) return;
    if (id && /Up|Down/.test(e.key)) { e.preventDefault(); actions[step < 0 ? 'up' : 'down'](id); query(`[data-drag="${id}"]`)?.focus(); return; }
    const g = e.target.closest?.('[role=radiogroup],[role=tablist]'); if (!g || !e.target.matches('[role=radio],[role=tab]')) return; // săgețile mută focusul; Enter sau Spațiu alege
    const l = [...g.querySelectorAll('[role=radio],[role=tab]')].filter(x => x.closest('[role=radiogroup],[role=tablist]') === g); e.preventDefault(); l[(l.indexOf(e.target) + step + l.length) % l.length].focus();
  });
  startDrag({ up: id => actions.up(id), down: id => actions.down(id) });
  document.addEventListener('pointerdown', e => { root.style.setProperty('--ex', (e.clientX / innerWidth * 2 - 1).toFixed(2)); root.style.setProperty('--ey', Math.min(1, e.clientY / innerHeight * 2).toFixed(2)); }, { passive: true }); // ochii din siglă privesc spre ultimul loc atins
  document.addEventListener('visibilitychange', () => { if (!document.hidden) actions.expire(ROUND_TTL); });
  addEventListener('resize', () => shown && fit(shown));

  const fonts = Promise.all(['40px "Dela Gothic One"', '500 18px "Familjen Grotesk"'].map(f => document.fonts.load(f, 'Ești ăț'))).catch(() => {});
  await Promise.race([fonts, new Promise(r => setTimeout(r, 1500))]); // fără fonturi după 1,5 s, jocul pornește oricum
  store.subscribe(keep); store.subscribe(render); keep(); render(store.get()); fonts.then(() => fit(shown));
  pwa?.start(app => store.set({ app }));
  return { store, run };
}
