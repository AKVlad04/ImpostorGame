// Desenul personajelor: colorează și suprapune straturile, apoi ține ultimele rezultate într-un depozit cu buget.
import { pieces, trim } from '../assets.js';
import { token } from '../dom.js';
import { CAT, HEX, dec } from './catalog.js';
import { files, layersOf, shadow } from './layers.js';
import { PIECES } from './pieces.js';

const W = 600, H = 800, CACHE_BUDGET = 11e6; // pixeli în depozit (~42 MB): figurinele mari a 10 jucători și cele mici de pe start; peste 10 se redesenează
const LIN = Float32Array.from({ length: 256 }, (_, i) => { i /= 255; return i <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4; });
const SR = Uint8ClampedArray.from({ length: 4097 }, (_, i) => { i /= 4096; return 255 * (i <= .0031308 ? i * 12.92 : 1.055 * i ** (1 / 2.4) - .055) + .5; });

// Pânzele eliberate se refolosesc: crearea și aruncarea lor la fiecare ecran umflă memoria mult peste ce e pe ecran.
const spare = [], SPARE = 6;
export function canvas(w, h) {
  const i = spare.findIndex(c => c.width === w && c.height === h); if (i < 0) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const c = spare.splice(i, 1)[0], x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); return c;
}
export function free(c) { if (spare.includes(c)) return; spare.push(c); if (spare.length > SPARE) zero(spare.shift()); }
const zero = c => { c.width = c.height = 0; }; // Safari dă memoria înapoi abia când dimensiunea devine 0

// Culoarea = K + culoare × D, în spațiu liniar. K și D sunt aceeași piesă randată pe negru și diferența față de alb.
let scratch = null;
function tint(k, d, hex, w, h) {
  if (!scratch || scratch.width < w || scratch.height < h) { if (scratch) zero(scratch); scratch = document.createElement('canvas'); scratch.width = Math.max(W, w); scratch.height = Math.max(H, h); }
  const x = scratch.getContext('2d', { willReadFrequently: true });
  x.clearRect(0, 0, w + 2, h + 2); x.drawImage(k, 0, 0, w, h); const K = x.getImageData(0, 0, w, h), p = K.data;
  x.clearRect(0, 0, w, h); x.drawImage(d, 0, 0, w, h); const q = x.getImageData(0, 0, w, h).data;
  const c = [1, 3, 5].map(i => LIN[parseInt(hex.slice(i, i + 2), 16)]);
  for (let i = 0; i < p.length; i += 4) if (p[i + 3]) for (let j = 0; j < 3; j++) p[i + j] = SR[Math.min(4096, (LIN[p[i + j]] + c[j] * LIN[q[i + j]]) * 4096 | 0)];
  x.putImageData(K, 0, 0); return scratch;
}

function draw(x, steps, images, k) {
  steps.forEach((s, i) => {
    const e = PIECES[s.n], dy = s.dy || 0, im = images[i], sh = shadow(s); if (!e) return;
    if (sh) { x.globalCompositeOperation = 'source-atop'; x.drawImage(im[im.length - 1], sh.b[0] * k, (sh.b[1] + dy) * k, (sh.b[2] - sh.b[0]) * k, (sh.b[3] - sh.b[1]) * k); x.globalCompositeOperation = 'source-over'; }
    if (s.only === 'umbra') return;
    const [l, t, r, b] = e.b, w = Math.round((r - l) * k), h = Math.round((b - t) * k);
    if (e.t) x.drawImage(tint(im[0], im[1], s.hex, w, h), 0, 0, w, h, l * k, (t + dy) * k, w, h); else x.drawImage(im[0], l * k, (t + dy) * k, w, h);
  });
}

// Lumina ambientală: podeaua își trimite culoarea în sus, pe jumătatea de jos a figurinei.
function ambient(x, h, w) {
  const env = token('--env'), g = x.createLinearGradient(0, h * .5, 0, h * .98); g.addColorStop(0, env + '00'); g.addColorStop(1, env + '59');
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
}

// O singură figurină pe rând: altfel 20 de jucători țin decodate toate piesele deodată.
let line = Promise.resolve(), idle = 0;
const IDLE = 4000; // după atâta liniște se eliberează tot ce servește numai la desen; figurile gata rămân
const rest = () => { trim(0); if (scratch) { zero(scratch); scratch = null; } spare.splice(0).forEach(zero); };
const queue = job => { clearTimeout(idle); const p = line.then(job); line = p.catch(() => {}).then(() => { trim(); clearTimeout(idle); idle = setTimeout(() => { line = line.then(rest); }, IDLE); }); return p; };
const paint = (steps, w, h, k, place) => queue(async () => {
  const images = await Promise.all(steps.map(s => pieces(files(s)))), c = canvas(w, h), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; if (place) x.translate(...place); draw(x, steps, images, k); return c;
});

const cache = new Map(); // cheie → { canvas: Promise, done: pânza gata sau null }
function remember(key, job) {
  let e = cache.get(key);
  if (e) { cache.delete(key); cache.set(key, e); return e.canvas; }
  e = { done: null }; e.canvas = job().then(c => { e.done = c; evict(); return c; }); e.canvas.catch(() => { if (cache.get(key) === e) cache.delete(key); }); // un eșec nu se ține minte
  cache.set(key, e); return e.canvas;
}
function evict() {
  let px = 0; for (const e of cache.values()) if (e.done) px += e.done.width * e.done.height;
  for (const [key, e] of cache) { if (px <= CACHE_BUDGET) break; if (!e.done || e.done.isConnected) continue; cache.delete(key); px -= e.done.width * e.done.height; const c = e.done; setTimeout(() => { if (!c.isConnected) free(c); }, 1000); } // răgaz pentru cine tocmai a cerut-o
}

// Personajul întreg. k = 1 → 600×800, k = .5 → 300×400 (destul pentru orice afișare sub 100 px CSS la 3×).
export const figure = (code, kind, k, backdrop = '') => remember([code, kind, k, backdrop].join('|'), async () => {
  const c = await paint(layersOf(dec(code), kind, backdrop), W * k, H * k, k); if (kind !== 'hat') ambient(c.getContext('2d'), c.height, c.width); return c;
});

// Miniatura unei singure piese (pentru editor), decupată strâns pe 176×176.
export const thumbnail = (key, id, code) => {
  const c = dec(code), hex = key === 'hair' ? HEX['hairColor' + c.hairColor] : HEX['color' + c.color], n = key === 'body' ? 'corp_' + id : key === 'eyes' ? `ochi_${id}_d` : key === 'neck' ? `gat_${id}_bob` : key === 'acc' ? (id === 'insigna' ? 'acc_insigna_bob' : id === 'casti' ? 'acc_casti_sus' : 'acc_' + id) : CAT[key].dir + '_' + id;
  return remember(['piesa', n, PIECES[n].t ? hex : ''].join('|'), () => { const [l, t, r, b] = PIECES[n].b, z = 176, k = Math.min(z / (r - l), z / (b - t), .9); return paint([{ n, hex, only: 'piesa' }], z, z, k, [z / 2 - (l + r) / 2 * k, z / 2 - (t + b) / 2 * k]); });
};
