// Ajutoare pentru pagină: text sigur, culori, actualizare pe loc, text mărit cât încape.
export const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const token = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim(); // o culoare din css/tokens.css

// Aduce elementul la noul HTML schimbând numai ce diferă: focusul, derularea, tranzițiile și figurinele desenate rămân.
export function morph(el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || a.dataset.key === b.dataset.key);
function kids(a, b) {
  const news = [...b.childNodes];
  news.forEach((n, i) => {
    let o = a.childNodes[i];
    if (n.nodeType === 1 && n.dataset.key) o = [...a.children].find(x => x.dataset.key === n.dataset.key) || null;
    if (o && same(o, n)) { if (a.childNodes[i] !== o) a.insertBefore(o, a.childNodes[i]); sync(o, n); } else a.insertBefore(n, a.childNodes[i] || null);
  });
  while (a.childNodes.length > news.length) a.lastChild.remove();
}
function sync(o, n) {
  if (o.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
  if ('timer' in o.dataset) return; // cronometrul își scrie singur textul
  for (const t of [...o.attributes]) if (!n.hasAttribute(t.name) && t.name !== 'data-ok') o.removeAttribute(t.name); // data-ok e pus de <im-fig>
  for (const t of n.attributes) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
  if (o.nodeName !== 'TEXTAREA') kids(o, n);
}

// data-fit="max,min": text pe un rând, mărit până umple lățimea.
export function fit(root) {
  root.querySelectorAll('[data-fit]').forEach(e => {
    const [max, min] = e.dataset.fit.split(',').map(Number); e.style.whiteSpace = 'nowrap'; e.style.overflowWrap = ''; e.style.fontSize = max + 'px';
    const w = e.scrollWidth, a = e.clientWidth; if (w > a) e.style.fontSize = Math.max(min, Math.floor(max * a / w)) + 'px';
    if (e.scrollWidth > e.clientWidth + 1) { e.style.whiteSpace = 'normal'; e.style.overflowWrap = 'anywhere'; }
  });
}
// Aduce fila și piesa aleasă din editor în mijlocul benzii.
export function center(root) {
  [['.ed-tabs', 'selected'], ['.ed-items', 'checked']].forEach(([q, a]) => { const b = root.querySelector(q), c = b && b.querySelector(`[aria-${a}=true]`); if (b) b.scrollLeft = c ? c.offsetLeft - b.clientWidth / 2 + c.offsetWidth / 2 : 0; });
}
