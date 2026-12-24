import { winners } from '../teams.js';

// Punctele unei runde terminate: { id: puncte }. Civilii iau câte unul pentru fiecare impostor, dar numai unul dacă i-au găsit din a doua acuzație (first); impostorii, câte unul, și când au ghicit cuvântul.
// La „Două tabere”, câte unul pentru fiecare din tabăra câștigătoare; la remiză, nimic.
export function points(r) {
  const { mode, kind, outcome, order, imps, called, first } = r;
  const give = (ids, n) => Object.fromEntries(ids.map(id => [id, n]));
  if (mode === 'tabere') return give(winners(r), 1);
  if (kind !== 'normal') return called === kind ? give(order, 1) : {};
  return outcome === 'prins' ? give(order.filter(id => !imps.includes(id)), first ? 1 : imps.length) : outcome === 'scapat' || outcome === 'ghicit' ? give(imps, 1) : {};
}
