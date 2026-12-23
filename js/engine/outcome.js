// Punctele unei runde terminate: { id: puncte }. Civilii iau câte unul pentru fiecare impostor, dar numai unul dacă i-au găsit din a doua acuzație (first); impostorii, câte unul, și când au ghicit cuvântul.
export function points({ kind, outcome, order, imps, called, first }) {
  const give = (ids, n) => Object.fromEntries(ids.map(id => [id, n]));
  if (kind !== 'normal') return called === kind ? give(order, 1) : {};
  return outcome === 'prins' ? give(order.filter(id => !imps.includes(id)), first ? 1 : imps.length) : outcome === 'scapat' || outcome === 'ghicit' ? give(imps, 1) : {};
}
