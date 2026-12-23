// Catalogul personajelor și regulile de potrivire. Date pure: fără DOM, fără desen.
// Un personaj e un obiect { body, color, hat, eyes, hair, hairColor, glasses, neck, acc, nose }; codul lui salvat e enc(personaj).
const L = s => s.split('|').map(x => x.split(':'));
// Identificatorii (prima parte) sunt stabili: ei se salvează. Numele se pot schimba oricând.
export const CAT = {
  hat: { name: 'Pălărie', dir: 'palarie', items: L('joben:Joben|melon:Melon|cowboy:Cowboy|sapca:Șapcă|bereta:Beretă|fes:Fes tricotat|clop:Clop cu pană|caciula:Căciulă de oaie|cununa:Cunună de Sânziene|toca:Tocă de bucătar|casca:Cască de șantier|moto:Cască de motor|marinar:Marinar|detectiv:Detectiv|absolvent:Absolvent|craciun:Moș Crăciun|vrajitor:Vrăjitor|coroana:Coroană|sombrero:Sombrero|petrecere:Coif de petrecere|ciuperca:Ciupercă|con:Con de trafic|galeata:Găleată|oala:Cratiță|strecuratoare:Strecurătoare|abajur:Abajur') },
  body: { name: 'Corp', dir: 'corp', items: L('bob:Bob|stalp:Stâlp|para:Pară|con:Con|popic:Popic|ou:Ou|cub:Bidon|inele:Inele') },
  color: { name: 'Culoare', items: [['tomata', 'Tomată', '#ff5a3c'], ['coral', 'Coral', '#ff8f7a'], ['portocala', 'Portocală', '#ff9630'], ['mustar', 'Muștar', '#ffc021'], ['lamaie', 'Lămâie', '#ece545'], ['mar', 'Măr', '#8bd450'], ['smarald', 'Smarald', '#1fa87f'], ['menta', 'Mentă', '#7fdcc0'], ['petrol', 'Petrol', '#138a99'], ['cer', 'Cer', '#8fd6f2'], ['albastru', 'Albastru', '#3a73ff'], ['cerneala', 'Cerneală', '#4654b8'], ['violet', 'Violet', '#8055f5'], ['lila', 'Lila', '#d2b4ff'], ['roz', 'Roz', '#ff86b8'], ['visina', 'Vișină', '#c42058'], ['caramida', 'Cărămidă', '#c9552f'], ['nisip', 'Nisip', '#ffd9c2'], ['fildes', 'Fildeș', '#f4ecdc'], ['ardezie', 'Ardezie', '#6a6478']] },
  eyes: { name: 'Ochi', dir: 'ochi', items: L('rotunzi:Rotunzi|somnorosi:Somnoroși|sireti:Șireți|mirati:Mirați|incruntati:Încruntați|genosi:Genoși|inegali:Inegali|ciclop:Ciclop|stelute:Steluțe|fericiti:Fericiți') },
  hair: { name: 'Barbă', dir: 'par', none: 'Fără', items: L('curbata:Curbată|pleostita:Pleoștită|subtire:Subțire|ghidon:Ghidon|morsa:Morsă|barbison:Barbișon|cioc:Mustață și cioc|plina:Barbă plină|lunga:Barbă lungă|impletita:Împletită|perciuni:Perciuni') },
  hairColor: { name: 'Culoarea bărbii', items: [['negru', 'Negru', '#3a2f38'], ['castaniu', 'Castaniu', '#7a4526'], ['roscat', 'Roșcat', '#c8602a'], ['blond', 'Blond', '#e8bd6a'], ['alb', 'Alb', '#f3ece2'], ['albastru', 'Albastru', '#4f7dff']] },
  glasses: { name: 'Ochelari', dir: 'ochelari', none: 'Fără', items: L('rotunzi:Rotunzi|patrati:Pătrați|soare:De soare|pisica:Ochi de pisică|lectura:De citit|monoclu:Monoclu|inimi:Inimi|stele:Stele|trei_d:3D|schi:De schi') },
  neck: { name: 'La gât', dir: 'gat', none: 'Nimic', items: L('papion:Papion|papion_mare:Papion de circ|cravata:Cravată|fular:Fular|guler:Guler plisat|margele:Mărgele|medalie:Medalie|bandana:Bandană') },
  acc: { name: 'Ceva în plus', dir: 'acc', none: 'Nimic', items: L('casti:Căști|cercei:Cercei|floare:Floare la ureche|creion:Creion la ureche|acadea:Acadea|trandafir:Trandafir|baloane:Pipă de săpun|plasture:Plasture|obraji:Obraji roșii|pistrui:Pistrui|insigna:Insignă|pelerina:Pelerină|aripi:Aripi|balon:Balon') },
  nose: { name: 'Nas', dir: 'nas', items: L('bila:Bilă|lung:Lung|cioc:Cioc|cartof:Cartof|nasture:Nasture') },
};
export const KEYS = ['body', 'color', 'hat', 'eyes', 'hair', 'hairColor', 'glasses', 'neck', 'acc', 'nose'];
export const HEX = {};
['color', 'hairColor'].forEach(k => CAT[k].items.forEach(i => { HEX[k + i[0]] = i[2]; }));
const has = (k, v) => (v === '' && CAT[k].none) || CAT[k].items.some(i => i[0] === v);
export const label = (k, v) => v ? CAT[k].items.find(i => i[0] === v)[1] : CAT[k].none;
export const enc = c => KEYS.map(k => c[k] || '-').join('.');
// Orice cod necunoscut revine la piesa implicită, ca o salvare veche să nu strice ecranul.
export const dec = t => { const v = String(t).split('.'), c = {}; KEYS.forEach((k, i) => { const x = v[i] === '-' ? '' : v[i]; c[k] = has(k, x) ? x : CAT[k].none ? '' : CAT[k].items[0][0]; }); return c; };
// Cele 20 de figurine din M3.5, scrise ca piese.
export const PRE = ['stalp.tomata.joben.rotunzi.-.negru.-.cravata.-.lung', 'para.albastru.galeata.mirati.-.negru.-.-.-.bila', 'con.mustar.caciula.somnorosi.curbata.castaniu.-.-.-.cartof', 'popic.roz.bereta.genosi.-.negru.-.fular.-.cioc', 'cub.smarald.casca.incruntati.pleostita.negru.-.-.-.bila', 'ou.petrol.toca.rotunzi.curbata.negru.-.-.-.cartof', 'bob.violet.ciuperca.sireti.-.negru.-.-.-.bila', 'para.lamaie.cowboy.inegali.-.negru.-.bandana.-.lung', 'con.tomata.petrecere.fericiti.-.negru.-.guler.-.bila', 'stalp.cer.con.ciclop.-.negru.-.-.-.cioc',
  'ou.cerneala.coroana.sireti.pleostita.alb.-.-.-.cartof', 'bob.portocala.oala.mirati.-.negru.-.-.-.lung', 'popic.mar.clop.rotunzi.ghidon.castaniu.-.-.-.cartof', 'cub.lila.abajur.genosi.-.negru.-.margele.-.cioc', 'ou.ardezie.melon.incruntati.-.negru.monoclu.papion.-.bila', 'con.coral.sombrero.somnorosi.morsa.negru.-.-.-.cartof', 'bob.visina.fes.rotunzi.-.negru.-.fular.-.lung', 'para.menta.vrajitor.somnorosi.lunga.alb.-.-.-.cioc', 'stalp.nisip.strecuratoare.inegali.-.negru.-.-.-.bila', 'popic.caramida.sapca.stelute.-.negru.-.medalie.-.cartof'].map(dec);

// Combinații care s-ar acoperi una pe alta: se păstrează piesa abia aleasă (last), cealaltă se scoate și i se spune jucătorului.
export const RULES = [
  ['hair', ['lunga'], 'neck', ['papion', 'papion_mare', 'medalie', 'cravata', 'margele'], 'barba lungă o acoperea'],
  ['hair', ['plina', 'impletita'], 'neck', ['papion', 'papion_mare', 'cravata'], 'barba o acoperea'],
  ['eyes', ['ciclop'], 'glasses', ['rotunzi', 'patrati', 'soare', 'pisica', 'lectura', 'monoclu', 'inimi', 'stele', 'trei_d'], 'un ciclop are nevoie de altceva; merg cei de schi'],
  ['hair', ['perciuni'], 'acc', ['casti'], 'perciunii nu încap sub căști'],
];
export function fix(c, last) {
  const o = { ...c }, out = [];
  for (const [k1, a, k2, b, why] of RULES) if (a.includes(o[k1]) && b.includes(o[k2])) { const drop = last === k2 ? k1 : k2; out.push([label(drop, o[drop]), why]); o[drop] = CAT[drop].none ? '' : CAT[drop].items[0][0]; }
  return { ch: o, dropped: out };
}
export const random = (rnd = Math.random) => { const p = a => a[Math.floor(rnd() * a.length)][0], c = {}; KEYS.forEach(k => { c[k] = CAT[k].none && rnd() < ({ hair: .45, glasses: .6, neck: .45, acc: .5 }[k]) ? '' : p(CAT[k].items); }); return fix(c).ch; };
