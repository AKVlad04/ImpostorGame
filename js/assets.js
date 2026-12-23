// Piesele grafice: descarcă pachetele la nevoie, decodează numai piesele cerute și le eliberează când trec de buget.
import { FILES, PACKS } from './characters/pieces.js';

const DIR = new URL('../assets/figurine/', import.meta.url);
const DECODED_BUDGET = 14e6; // pixeli decodați ținuți între desene (~53 MB, eliberați în repaus); cu 3e6, la 20 de jucători piesele se decodau iar la fiecare rundă și procesul grafic trecea de 1,2 GB
const packs = new Map(), decoded = new Map();
let pixels = 0;

const pack = i => {
  if (!packs.has(i)) packs.set(i, fetch(new URL(PACKS[i] + '.bin', DIR)).then(r => { if (!r.ok) throw Error(`${PACKS[i]}.bin: ${r.status}`); return r.arrayBuffer(); }).catch(e => { packs.delete(i); throw e; })); // o descărcare eșuată se reia la următoarea cerere
  return packs.get(i);
};

async function piece(name) {
  let img = decoded.get(name);
  if (img) { decoded.delete(name); decoded.set(name, img); return img; } // cea mai recent folosită trece la coadă
  const f = FILES[name]; if (!f) throw Error('Piesă necunoscută: ' + name);
  img = await createImageBitmap(new Blob([new Uint8Array(await pack(f[0]), f[1], f[2])], { type: 'image/webp' }));
  if (decoded.has(name)) { img.close(); return decoded.get(name); } // cerută de două ori în același timp
  decoded.set(name, img); pixels += img.width * img.height; return img;
}
// Pornește descărcarea primului pachet cât timp se încarcă fonturile. (<link rel=preload as=fetch> e ignorat de WebKit, care descarcă apoi a doua oară.)
export const warm = () => { pack(0).catch(() => {}); };
export const pieces = names => Promise.all(names.map(piece));

// Se cheamă numai între desene, când nicio piesă nu e în lucru.
export function trim(budget = DECODED_BUDGET) {
  for (const [n, img] of decoded) { if (pixels <= budget) break; decoded.delete(n); pixels -= img.width * img.height; img.close(); }
}
