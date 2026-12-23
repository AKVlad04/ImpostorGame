// Mutarea unui jucător cu degetul. Se mută vecinul în pagină, ca elementul tras să nu piardă gestul.
export function startDrag({ up, down }) {
  let id = null, row = null, pid = null;
  const end = e => { if (pid !== e.pointerId) return; row.classList.remove('dragging'); id = row = pid = null; };
  document.addEventListener('pointerdown', e => { const h = e.target.closest('[data-drag]'); if (!h || pid !== null || h.closest('.leave')) return; e.preventDefault(); id = h.dataset.drag; pid = e.pointerId; row = h.closest('[data-row]'); row.classList.add('dragging'); });
  document.addEventListener('pointermove', e => {
    if (pid !== e.pointerId) return;
    const a = row.previousElementSibling, b = row.nextElementSibling, mid = x => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
    if (a && e.clientY < mid(a)) { row.after(a); up(id); row.classList.add('dragging'); } else if (b && e.clientY > mid(b)) { row.before(b); down(id); row.classList.add('dragging'); }
  });
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
}
