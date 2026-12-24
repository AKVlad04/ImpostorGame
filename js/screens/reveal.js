// Dezvăluirea C: cartea iese de sub pălărie cât ții apăsat. Secretul e în pagină numai cât se vede.
import { PIECES } from '../characters/pieces.js';
import { byId, figure, nameOf } from '../view.js';

const NEED = 600, ARM = 140, AUTO = 5000, REST = 300, EDGE = 28; // ms de vedere, ms de protecție, ascundere automată la „Atinge”, pauză după ascundere; px în jurul butonului
const BACK = '<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="bk" width="100" height="100" patternUnits="userSpaceOnUse"><path style="fill:var(--s2)" d="M0 0h100v100H0z"/><path style="fill:var(--a0)" d="M0 0h50a50 50 0 0 1-50 50z"/><path style="fill:var(--a1)" d="M100 100H50a50 50 0 0 1 50-50z"/><circle style="fill:var(--a2)" cx="75" cy="25" r="25"/><path style="fill:var(--a3)" d="M0 100V50a50 50 0 0 1 50 50z"/></pattern></defs><path fill="url(#bk)" d="M0 0h300v300H0z"/></svg>';

export function reveal(state) {
  const id = state.round.turn, c = byId(state, id).character, brim = (PIECES['palarie_' + c.hat]?.f || 420) / 800; // unde se termină borul, ca pălăria să stea exact pe marginea cărții
  return `<h2 class="me">${nameOf(state)(id)}</h2><div class="rv rv-c" style="--br:${brim}">${figure(c, 'sta', 'fg doarcorp', 'doar="corp"')}<div class="scoate"><div class="card dos">${BACK}</div><div class="card fata"><p data-big></p><p data-small></p></div></div>${figure(c, 'sta', 'fg doarpalarie', 'doar="palarie"')}</div><p class="msg" data-status role="status"></p>
  <button class="pad" data-hold aria-label="Arată cartea. ${state.settings.tap ? 'Atinge' : 'Ține apăsat'} ca să vezi"><i></i><span>Arată cartea</span></button>
  <div class="two"><button class="lk" data-notme data-do="notMe">Nu sunt eu</button><button class="go" data-confirm disabled>Am văzut</button></div>`;
}

// Aceeași mărime de pornire pentru orice rol; scade numai cât trebuie ca textul să încapă, fără despărțire în silabe.
export function fill(el, text) {
  const b = document.createElement('span'); b.dataset.txt = ''; b.textContent = text; el.style.fontSize = ''; el.replaceChildren(b);
  const fits = () => b.scrollWidth <= el.clientWidth && b.offsetHeight <= el.clientHeight;
  let px = parseFloat(getComputedStyle(el).fontSize); while (px > 16 && !fits()) el.style.fontSize = --px + 'px';
  b.style.overflowWrap = fits() ? '' : 'anywhere'; // numai un cuvânt foarte lung, fără spații, ajunge aici
}

// Ținerea apăsată. secret() se cheamă abia când cartea se arată. Întoarce oprirea, care ascunde tot.
// seen = ms văzuți până acum; onShow(), onSeen(ms), onDone(), onBackground() anunță aplicația.
export function startHold(sec, { tap, seen, secret, onShow, onSeen, onDone, onBackground }) {
  const $ = q => sec.querySelector(q), pad = $('[data-hold]'), big = $('[data-big]'), small = $('[data-small]'), msg = $('[data-status]'), ok = $('[data-confirm]'), no = $('[data-notme]');
  const ac = new AbortController(), on = (t, e, f, o) => t.addEventListener(e, f, { signal: ac.signal, ...o });
  let pid = null, arm = 0, frame = 0, auto = 0, raf = 0, visible = false, t0 = 0, used = false, okAt = 0;
  const total = () => seen + (visible ? performance.now() - t0 : 0);
  const put = st => { sec.dataset.state = st; };
  const face = pad.querySelector('span'), closed = [face.textContent, pad.getAttribute('aria-label')], label = (text, aria = text) => { face.textContent = text; pad.setAttribute('aria-label', aria); };
  const progress = () => { const t = total(); pad.style.setProperty('--p', Math.min(1, t / NEED)); if (visible && t < NEED) raf = requestAnimationFrame(progress); };
  function refresh() {
    const enough = seen >= NEED; no.hidden = seen > 0; ok.disabled = !enough || visible;
    if (!visible) msg.textContent = enough ? 'Poți să te mai uiți o dată.' : seen ? 'Mai ține puțin.' : tap ? 'Atinge ca să vezi.' : 'Ține apăsat ca să vezi.';
  }
  function show() {
    if (visible || used) return; visible = true; t0 = performance.now();
    const v = secret(); small.textContent = v.small; small.style.fontSize = small.style.padding = ''; fill(big, v.big);
    // Patru nume lungi pe un ecran mic: scad ele, nu cuvântul.
    const px = e => parseFloat(getComputedStyle(e).fontSize); if (v.small.includes('\n')) for (let n = px(small); n > 11 && px(big) < 22;) { small.style.fontSize = --n + 'px'; small.style.padding = 0; fill(big, v.big); }
    put('visible'); onShow?.();
    if (tap) label('Ascunde cartea'); no.hidden = true; ok.disabled = true; msg.textContent = tap ? 'Atinge din nou ca să ascunzi.' : 'Ridică degetul ca să ascunzi.';
    cancelAnimationFrame(raf); progress(); if (tap) auto = setTimeout(hide, AUTO);
  }
  function hide() { // sincron: întâi dispare secretul, apoi restul
    big.textContent = ''; small.textContent = '';
    clearTimeout(arm); cancelAnimationFrame(frame); clearTimeout(auto); pid = null;
    if (visible) { seen = total(); visible = false; okAt = performance.now() + REST; progress(); put('hidden'); if (tap) label(...closed); onSeen(seen); }
    else if (sec.dataset.state === 'holding') { put(seen ? 'hidden' : 'ready'); pad.classList.remove('nudge'); void pad.offsetWidth; pad.classList.add('nudge'); }
    refresh();
  }
  on(pad, 'pointerdown', e => {
    if (tap || used || pid !== null || visible || !e.isPrimary || e.button) return;
    e.preventDefault(); pid = e.pointerId; try { pad.setPointerCapture(pid); } catch { /* degetul s-a ridicat deja */ }
    put('holding'); arm = setTimeout(() => { frame = requestAnimationFrame(show); }, ARM); // cadrul în plus lasă o ridicare aflată în coadă să fie tratată întâi
  });
  on(document, 'pointerdown', e => { if (pid !== null && e.pointerId !== pid) hide(); }, { capture: true });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => on(pad, t, e => { if (e.pointerId === pid) hide(); }));
  on(pad, 'pointermove', e => { if (e.pointerId !== pid) return; const b = pad.getBoundingClientRect(); if (e.clientX < b.left - EDGE || e.clientX > b.right + EDGE || e.clientY < b.top - EDGE || e.clientY > b.bottom + EDGE) hide(); });
  on(pad, 'click', e => { e.preventDefault(); if (tap && !used) visible ? hide() : show(); });
  on(pad, 'keydown', e => { if (tap || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); if (!e.repeat && !visible) { put('holding'); show(); } });
  on(pad, 'keyup', e => { if (!tap && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); hide(); } });
  on(pad, 'blur', () => { if (visible) hide(); });
  on(sec, 'contextmenu', e => e.preventDefault());
  on(window, 'blur', hide); on(window, 'pagehide', hide);
  on(matchMedia('(orientation: portrait)'), 'change', hide);
  on(document, 'visibilitychange', () => { if (document.hidden) { hide(); onBackground(); } });
  on(ok, 'click', () => { if (used || visible || seen < NEED || performance.now() < okAt) return; used = true; ok.disabled = true; onDone(); });
  put(seen ? 'hidden' : 'ready'); progress(); refresh();
  return () => { hide(); used = true; ac.abort(); };
}
