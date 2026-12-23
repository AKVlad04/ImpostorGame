// Ce straturi compun un personaj și în ce ordine. Pur: aceleași reguli sunt folosite de desen, de teste și de împachetarea pieselor.
import { HEX } from './catalog.js';
import { PIECES } from './pieces.js';

export const UP = 64; // cu câți pixeli urcă ochelarii la ochi când se scoate pălăria
// Un pas de desen: { n: piesa, hex: culoarea, dy: deplasare verticală, b: corpul (pentru umbră), only: 'piesa' | 'umbra' }
export const files = s => { const e = PIECES[s.n]; if (!e) return []; const o = s.only === 'umbra' ? [] : e.t ? [s.n + '.k', s.n + '.d'] : [s.n], sh = shadow(s); return sh ? o.concat(sh.f) : o; };
export const shadow = s => { const e = PIECES[s.n]; if (!e || !e.s || s.only === 'piesa') return null; const k = e.s[s.b] ? s.b : e.s['*'] ? '*' : null; return k && { f: s.n + '.s' + (k === '*' ? '' : '-' + k), b: e.s[k] }; };

const BACK = ['pelerina', 'aripi', 'balon'];
function steps(c, open) { // open = pălăria e ridicată: cap întreg, ochi, ochelari la ochi
  const hx = HEX['color' + c.color], hr = HEX['hairColor' + c.hairColor], dy = c.body === 'ou' ? 5 : 0, b = c.body, o = [];
  if (BACK.includes(c.acc)) o.push({ n: 'acc_' + c.acc });
  o.push({ n: `corp_${b}${open ? '' : '_cut'}`, hex: hx });
  if (open) o.push({ n: `ochi_${c.eyes}_${open === 's' ? 's' : 'd'}`, hex: hx, dy });
  if (c.neck) o.push({ n: `gat_${c.neck}_${b}`, b });
  if (c.acc === 'insigna') o.push({ n: 'acc_insigna_' + b, b });
  if (c.acc === 'casti') o.push({ n: open ? 'acc_casti_sus' : 'acc_casti', dy });
  if (['obraji', 'pistrui', 'plasture'].includes(c.acc)) o.push({ n: 'acc_' + c.acc, dy });
  o.push(c.hair && c.hair !== 'perciuni' ? { n: 'par_' + c.hair, hex: hr, dy } : { n: 'gura', dy });
  if (c.hair === 'perciuni') o.push({ n: 'par_perciuni', hex: hr, dy });
  o.push({ n: 'nas_' + c.nose, hex: hx, dy });
  if (c.glasses) o.push({ n: 'ochelari_' + c.glasses, dy: dy - (open ? UP : 0), only: open ? 'piesa' : '' });
  if (['cercei', 'floare', 'creion', 'acadea', 'trandafir', 'baloane'].includes(c.acc)) o.push({ n: 'acc_' + c.acc, dy });
  if (!open) o.push({ n: 'palarie_' + c.hat, b, only: 'umbra', dy: -lift(c) });
  return o;
}
const BRIM = 408; // rândul până unde poate coborî borul peste ochelari
const lift = c => { const e = PIECES['palarie_' + c.hat]; return c.glasses && e ? Math.max(0, Math.min(34, e.f - BRIM)) : 0; };
export const hatStep = c => ({ n: 'palarie_' + c.hat, only: 'piesa', dy: -lift(c) });

// Straturile unei imagini: 'jos' = pălăria pe cap, 'sus' = cap descoperit, 'hat' = numai pălăria, 'tot' = jos + pălăria. backdrop = 'formă:#culoare'.
export function layersOf(c, kind, backdrop) {
  const st = kind === 'hat' ? [hatStep(c)] : kind === 'jos' ? steps(c) : kind === 'tot' ? steps(c).concat(hatStep(c)) : steps(c, kind === 'sus-s' ? 's' : 'd');
  if (backdrop && kind !== 'hat') { const [n, hex] = backdrop.split(':'); st.unshift({ n: 'panou_' + n, hex, only: 'piesa' }); }
  return st;
}
