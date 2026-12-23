// <im-fig c="cod" s="jos|sus|zbor|salut|sta|ochi" mic b="formă:culoare">  sau  <im-fig p="hat:joben" c="cod"> pentru miniaturi.
// doar="corp" | "palarie" desenează o singură jumătate (la dezvăluire, cartea stă între ele).
// mic = rezoluție la jumătate; g="s" = privește în stânga. data-ok apare când desenul e gata.
import { canvas, figure, free, thumbnail } from './render.js';

const CSS = `<style>:host{display:block;position:relative;aspect-ratio:3/4;pointer-events:none}:host([p]){aspect-ratio:1}canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.h{transform-origin:50% 45%;transition:transform var(--ft,.34s) cubic-bezier(.3,1.45,.5,1)}
:host([s=sus]) .h{transform:translate(4%,-17%) rotate(9deg)}:host([s=zbor]) .h{transform:translate(43%,-15%) rotate(48deg) scale(.72)}:host([s=salut]) .h{transform:translate(-20%,-14%) rotate(-24deg)}:host([s=ochi]) .h{transform:translate(0,-19%)}</style>`;

class Figure extends HTMLElement {
  static observedAttributes = ['c', 's', 'p', 'g', 'b', 'mic', 'doar'];
  #turn = 0; #copies = new Set();
  connectedCallback() { if (!this.shadowRoot) this.attachShadow({ mode: 'open' }).innerHTML = CSS; if (!this.hasAttribute('role')) this.setAttribute('aria-hidden', 'true'); this.draw(); }
  disconnectedCallback() { this.#turn++; this.#clear([]); }
  attributeChangedCallback(n, a, b) { if (this.isConnected && this.shadowRoot && a !== b) this.draw(); }
  async draw() {
    delete this.dataset.ok; const turn = ++this.#turn, at = n => this.getAttribute(n), code = at('c') || '', s = at('s') || 'jos', small = this.hasAttribute('mic'), k = small ? .5 : 1, bd = at('b') || '';
    const half = at('doar'), want = at('p') ? [thumbnail(...at('p').split(':'), code)] : small && s === 'jos' && !half ? [figure(code, 'tot', k, bd)] : [half === 'palarie' ? null : figure(code, s === 'jos' || s === 'sta' ? 'jos' : at('g') === 's' ? 'sus-s' : 'sus', k, bd), half === 'corp' ? null : figure(code, 'hat', k)];
    let got; try { got = await Promise.all(want); } catch (e) { console.warn(e.message); return; }
    if (turn !== this.#turn) return;
    // Pânza din depozit intră direct în pagină; se copiază numai dacă e deja afișată în altă parte.
    const own = got.map(c => { if (!c || !c.isConnected || c.getRootNode() === this.shadowRoot) return c; const n = canvas(c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); this.#copies.add(n); return n; });
    this.#clear(own); own.forEach((c, i) => { if (!c) return; c.className = i ? 'h' : ''; c.setAttribute('part', i ? 'h' : 'b'); if (c.parentNode !== this.shadowRoot) this.shadowRoot.insertBefore(c, i ? null : this.shadowRoot.querySelector('.h')); }); // pălăria rămâne în pagină (altfel și-ar pierde mișcarea), deci corpul nou intră sub ea
    this.dataset.ok = '1';
  }
  #clear(keep) { this.shadowRoot?.querySelectorAll('canvas').forEach(c => { if (keep.includes(c)) return; c.remove(); if (this.#copies.delete(c)) free(c); }); }
}
customElements.define('im-fig', Figure);
