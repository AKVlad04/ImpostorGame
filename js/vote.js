// Votul secret: buletine, numărătoare, un singur revot, tragere la sorți. Pur, fără DOM; hazardul vine din afară.
//
// Trăiește în rundă, ca r.vote: { cast { idAlegător: [aleși] }, again (revotul: { pool, seats, sure, cast }) sau null, ids (cine e acuzat, după ultimul buletin) sau null, lots [cine a ieșit la sorți] }.
// Un buletin are exact atâtea nume câte locuri sunt, ['toti'] sau ['nimeni'], ori e [] = abținere. Se ține pe telefon numai cât durează runda.
export const openVote = r => ({ ...r, vote: { cast: {}, again: null, ids: null, lots: [] } });
const sheet = v => v.again || v, voted = (r, cast) => r.order.every(id => Object.hasOwn(cast, id));
export const places = r => r.vote.again ? r.vote.again.seats : r.k; // câte nume are un buletin acum
export const cast = r => Object.keys(sheet(r.vote).cast).length;
export const voter = r => r.order.find(id => !Object.hasOwn(sheet(r.vote).cast, id)); // cine urmează; cine a votat nu mai vine la rând
export const choices = (r, id) => (r.vote.again?.pool || r.order).filter(x => x !== id);
// Se arată ce a hotărât votul (sau egalitatea, înainte de revot), nu un buletin.
export const decided = r => !!r.vote.ids || !!r.vote.again && !cast(r);

// Numărătoarea unui rând de buletine: { ids } sau, la egalitate, { sure, tied, seats }. names = candidații, în ordinea mesei.
// „Toți” și „Nimeni” cer peste jumătate din voturile exprimate. Altfel contează numai numele; dacă n-a scris nimeni niciunul, nu e acuzat nimeni.
function count(list, names, seats) {
  const l = Object.values(list).filter(b => b.length), n = id => l.filter(b => b.includes(id)).length, call = ['toti', 'nimeni'].find(x => n(x) * 2 > l.length); if (call) return { ids: [call] };
  const rank = [...names].sort((a, b) => n(b) - n(a)); if (!rank.length) return { ids: [] };
  const last = n(rank[seats - 1]), sure = rank.filter(id => n(id) > last), tied = rank.filter(id => n(id) === last);
  return sure.length + tied.length === seats ? { ids: [...sure, ...tied] } : { sure, tied, seats: seats - sure.length };
}
const first = r => count(r.vote.cast, r.order.filter(id => Object.values(r.vote.cast).some(b => b.includes(id))), r.k); // un singur buletin cu nume ajunge pentru K candidați
const second = r => count(r.vote.again.cast, r.vote.again.pool, r.vote.again.seats);

const fits = (r, id, b, again) => Array.isArray(b) && (!b.length || !again && b.length === 1 && !!r.calls?.includes(b[0]) || b.length === (again ? again.seats : r.k) && new Set(b).size === b.length && b.every(x => x !== id && (again ? again.pool : r.order).includes(x)));
// Buletinul celui care e la rând; după ultimul, și rezultatul. draw(listă, n) = tragerea uniformă a motorului.
export function vote(r, ballot, draw) {
  const id = voter(r), v = r.vote, s = sheet(v); if (!id || v.ids) throw Error('Votul s-a încheiat'); if (!fits(r, id, ballot, v.again)) throw Error('Buletin greșit');
  const list = { ...s.cast, [id]: [...ballot] }, n = { ...r, vote: v.again ? { ...v, again: { ...v.again, cast: list } } : { ...v, cast: list } }; if (!voted(r, list)) return n;
  const c = v.again ? second(n) : first(n), sure = v.again?.sure || [];
  if (c.ids) return { ...n, vote: { ...n.vote, ids: [...sure, ...c.ids] } };
  if (!v.again) return { ...n, vote: { ...n.vote, again: { pool: c.tied, seats: c.seats, sure: c.sure, cast: {} } } };
  const lots = draw(c.tied, c.seats); return { ...n, vote: { ...n.vote, ids: [...sure, ...c.sure, ...lots], lots } };
}

// Un vot citit de pe telefon: se numără din nou și trebuie să iasă la fel.
export function isVote(r) {
  const v = r.vote, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), good = (c, again) => !!c && typeof c === 'object' && Object.entries(c).every(([id, b]) => r.order.includes(id) && fits(r, id, b, again));
  if (!v || typeof v !== 'object' || !good(v.cast, null) || !Array.isArray(v.lots)) return false; const open = v.ids === null && !v.lots.length;
  if (!voted(r, v.cast)) return v.again === null && open;
  const c = first(r); if (c.ids) return v.again === null && same(v.ids, c.ids) && !v.lots.length;
  const a = v.again; if (!a || !same([a.pool, a.seats, a.sure], [c.tied, c.seats, c.sure]) || !good(a.cast, a)) return false; if (!voted(r, a.cast)) return open;
  const d = second(r); if (d.ids) return same(v.ids, [...a.sure, ...d.ids]) && !v.lots.length;
  return v.lots.length === d.seats && new Set(v.lots).size === d.seats && v.lots.every(x => d.tied.includes(x)) && same(v.ids, [...a.sure, ...d.sure, ...v.lots]);
}

// Ce rămâne după verdict, fără cine pe cine: voturile primite, abținerile și, pentru statisticile de mai târziu, câți impostori a nimerit fiecare alegător, din primul tur.
export function summary(r) {
  const totals = (list, names) => ({ got: Object.fromEntries(names.map(id => [id, Object.values(list).filter(b => b.includes(id)).length])), none: Object.values(list).filter(b => !b.length).length }), { again: a, ids, lots } = r.vote;
  return { ...totals(r.vote.cast, [...r.order, ...(r.calls || [])]), again: a && { ...totals(a.cast, a.pool), seats: a.seats }, ids, lots, hits: Object.fromEntries(Object.entries(r.vote.cast).filter(([, b]) => r.order.includes(b[0])).map(([id, b]) => [id, b.filter(x => r.imps.includes(x)).length])) };
}
