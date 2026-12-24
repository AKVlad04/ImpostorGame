// Răsturnările de situație: o regulă nouă pentru un singur tur de indicii. Pur, fără DOM; momentul și regula le alege motorul.
//
// Id-urile sunt stabile: ele se salvează în istoric. text = instrucțiunea de pe carte.
//   nu    modurile în care nu se potrivește        fara  categoriile la care nu se potrivește
//   cand  'dupa' = are sens numai la al doilea tur  stie  cere să știi despre ce e vorba: nu iese în Clasic când impostorul nu primește nimic, fiindcă l-ar da de gol
import { CATEGORIES } from './config.js';

const LUME = ['vedete', 'artisti', 'personaje', 'meserii'], LOC = ['locuri', 'tari', 'zilnic', 'vacante'], GUST = ['mancare', 'lume', 'dulciuri'], ADULTI = CATEGORIES.filter(c => c.rating).map(c => c.id), OM = ['unul'];
export const TWISTS = [
  // Fără vorbe
  { id: 'mima', title: 'Mimă', text: 'Fără cuvinte. Fiecare îl arată cu mâinile și cu fața, cel mult cinci secunde.', stie: true },
  { id: 'sunete', title: 'Numai sunete', text: 'Fiecare scoate un singur sunet care i se potrivește. Cuvintele nu sunt permise.' },
  { id: 'desen', title: 'Desen în aer', text: 'Desenează-l în aer, cu un deget. Fără explicații la final.', stie: true },
  { id: 'statuie', title: 'Statuia', text: 'Fă o statuie inspirată de el și rămâi așa până trece rândul la următorul.' },
  { id: 'obiect', title: 'Dovada de pe masă', text: 'Arată ceva din jur care îți amintește de el. Spui doar: „Asta.”' },
  { id: 'dans', title: 'Mișcarea lui', text: 'Dacă ar fi un dans, cum ar arăta? O singură mișcare, din scaun sau din picioare.' },
  // Cum se spune
  { id: 'cantat', title: 'Se cântă!', text: 'Indiciul se cântă, pe orice melodie. Falsul e binevenit.' },
  { id: 'soapta', title: 'În șoaptă', text: 'Tot turul se joacă în șoaptă, de parcă doarme cineva în camera cealaltă.' },
  { id: 'accent', title: 'Cu accent', text: 'Dă indiciul cu accentul altei regiuni sau al altei țări.' },
  { id: 'telenovela', title: 'Telenovelă', text: 'Dă indiciul cu dramă: suspin, privire în zare, pauză lungă.' },
  { id: 'ochi', title: 'Ochi în ochi', text: 'Alege pe cineva și dă indiciul privindu-l fix în ochi. Fără să râzi, dacă poți.' },
  { id: 'comentator', title: 'Comentatorul', text: 'Descrie-l ca un comentator sportiv în minutul 90. Repede și tare.' },
  // Forme fixe
  { id: 'doua', title: 'Exact două cuvinte', text: 'Nici unul, nici trei. Două.' },
  { id: 'rima', title: 'Poeții mesei', text: 'Indiciul are două versuri care rimează. Calitatea nu contează.' },
  { id: 'intrebare', title: 'Numai întrebări', text: 'Indiciul tău e o întrebare. Nimeni nu are voie să răspundă.' },
  { id: 'emoji', title: 'Trei emoji', text: 'Spune trei emoji care îl descriu. Nu spui de ce le-ai ales.' },
  { id: 'numar', title: 'Un singur număr', text: 'Spune un număr care are legătură cu el. Fără explicații, oricât ar insista.' },
  { id: 'culoare', title: 'O culoare și un miros', text: 'Atât spui: o culoare și un miros.' },
  { id: 'cinci', title: 'Cinci secunde', text: 'Vorbește despre el cinci secunde, fără pauză și fără „ăăă”. Restul numără.' },
  { id: 'comparatie', title: 'Mai bun, mai rău', text: 'Completează: „E mai bun decât…, dar mai rău decât…”' },
  // Pe dos
  { id: 'opus', title: 'Pe dos', text: 'Descrie exact opusul lui.', nu: OM, fara: LUME, stie: true },
  { id: 'nueste', title: 'Ce NU este', text: 'Spune un lucru care sigur nu este.', stie: true },
  { id: 'minciuna', title: 'Minciună sfruntată', text: 'Spune ceva complet fals despre el, cu cea mai serioasă față.', stie: true },
  // Alte voci
  { id: 'copil', title: 'Pentru un copil de cinci ani', text: 'Explică-l unui copil de cinci ani. Fără cuvinte complicate.', fara: ADULTI, stie: true },
  { id: 'bunica', title: 'Ce-ar zice bunica?', text: 'Spune-ți indiciul cu vorbele bunicii. Ea ce părere are despre el?' },
  { id: 'extraterestru', title: 'Raport de pe Pământ', text: 'Ești extraterestru și îl vezi prima oară. Ce raportezi acasă?', stie: true },
  { id: 'stiri', title: 'Știre de ultimă oră', text: 'Anunță-l ca la știrile de la ora cinci. Cu gravitate.' },
  { id: 'avocat', title: 'Apărarea are cuvântul', text: 'Ești avocatul lui. O singură propoziție în fața judecătorului.' },
  { id: 'reclama', title: 'Pauză publicitară', text: 'Fă-i o reclamă de o propoziție. Trebuie să-l vrea toată masa.' },
  { id: 'recenzie', title: 'Recenzie', text: 'Câte stele îi dai, din cinci, și de ce? Pe scurt, ca pe internet.' },
  { id: 'vocal', title: 'Mesaj vocal', text: 'Lasă-i un mesaj vocal. Nu ți-a mai răspuns de trei zile.' },
  { id: 'roast', title: 'Roast', text: 'Câte o înțepătură fiecare. Cu dragoste, dar fără milă.' },
  { id: 'agatat', title: 'Replică de agățat', text: 'Spune-i celui din dreapta o replică de agățat inspirată de el.', nu: OM },
  { id: 'despartire', title: 'Nu ești tu, sunt eu', text: 'Te desparți de el. Explică-i de ce nu mai merge.' },
  // Dacă…
  { id: 'pret', title: 'Cât ai plăti?', text: 'Spune o sumă în lei. Nu o justifici.', nu: OM, fara: [...LUME, ...LOC] },
  { id: 'insula', title: 'Insula pustie', text: 'Ai rămas numai cu el pe o insulă pustie. La ce îl folosești?', nu: OM, fara: LOC },
  { id: 'cadou', title: 'Cadoul', text: 'Cui i l-ai face cadou și cu ce ocazie?', nu: OM, fara: [...LUME, ...LOC] },
  { id: 'film', title: 'La cinema', text: 'Dacă ar fi un film, ce titlu ar avea?', fara: ['filme', 'personaje'] },
  { id: 'vreme', title: 'Buletin meteo', text: 'Dacă ar fi vreme, ce-ar fi afară? Spune prognoza.', fara: ['natura'] },
  { id: 'om', title: 'Dacă ar fi om', text: 'Câți ani ar avea și unde ar lucra?', nu: OM, fara: [...LUME, 'animale'] },
  { id: 'reteta', title: 'Rețeta', text: 'Trei ingrediente din care e făcut. Nu trebuie să existe.', fara: GUST },
  { id: 'superputere', title: 'Superputerea', text: 'Ce superputere are și când n-o folosește bine?' },
  { id: 'horoscop', title: 'Horoscopul', text: 'Ce zodie e și ce-l așteaptă săptămâna viitoare?' },
  { id: 'lege', title: 'Lege nouă', text: 'Dă o lege despre el. Începi cu „De azi e interzis să…”' },
  { id: 'ascuns', title: 'Vine poliția!', text: 'Unde îl ascunzi? Ai o propoziție și foarte puțin timp.', fara: LOC },
  { id: 'muzeu', title: 'La muzeu, în anul 2300', text: 'Citește eticheta de sub el, așa cum o vor vedea vizitatorii.', nu: OM },
  // Cu ceilalți
  { id: 'gasca', title: 'Cine din gașcă?', text: 'Cu cine de la masă seamănă? Arată persoana și spune de ce, în trei cuvinte.', nu: OM },
  { id: 'amintire', title: 'Mai ții minte?', text: 'Povestește o amintire cu el, adevărată sau inventată. Cel mult două propoziții.' },
  { id: 'lant', title: 'Lanțul', text: 'Începi indiciul cu ultimul cuvânt spus de cel dinaintea ta.' },
  { id: 'poveste', title: 'Povestea mesei', text: 'Inventați împreună o poveste cu el. Fiecare adaugă o propoziție.' },
  { id: 'degete', title: 'La trei, pe degete', text: 'Numărați până la trei și arătați toți, din degete, cât vă place, de la 1 la 10. Apoi fiecare spune de ce, într-un cuvânt.' },
  { id: 'imitatie', title: 'Imitația', text: 'Repetă indiciul din primul tur al celui din dreapta, imitându-l. Apoi adaugă un cuvânt de la tine.', cand: 'dupa' },
  { id: 'vecin', title: 'Avocatul vecinului', text: 'Apără indiciul dat mai devreme de cel din stânga, de parcă ar fi al tău.', cand: 'dupa' },
  { id: 'invers', title: 'Marșarier', text: 'Turul merge invers: începe cine a vorbit ultimul. Un indiciu nou, dintr-un singur cuvânt.', cand: 'dupa' },
];
const by = new Map(TWISTS.map(t => [t.id, t]));
export const twistOf = r => by.get(r.twist?.id); // un id scos între versiuni nu strică runda
// Cartea trebuie arătată acum: încă n-a fost văzută, iar cele de după primul tur așteaptă semnalul mesei (r.tour).
export const twistDue = r => !!twistOf(r) && !r.twist.seen && !(r.twist.after && r.tour);

// cats = categoriile cuvântului; own = e dintr-o categorie a grupului, despre care nu știm nimic. La „Unul dintre noi” secretul e o persoană, deci categoriile nu contează.
export function twistFits(t, { mode, help, cats = [], own = false }) {
  if (t.nu?.includes(mode)) return false; if (mode === 'unul') return true;
  if (mode === 'clasic' && help === 'nimic' && (t.stie || t.fara)) return false; // o regulă legată de categorie i-ar spune impostorului ceva ce n-ar trebui să știe
  return !t.fara || !own && !t.fara.some(c => cats.includes(c));
}
