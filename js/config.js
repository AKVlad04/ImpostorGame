// Constante ale aplicației. Culorile nu stau aici, ci în css/tokens.css.
export const APP_VERSION = '1.1.0'; // cea arătată în Setări; actualizările se recunosc singure, după conținut (sw.js)
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 20;
export const MAX_NAME = 20;
export const MAX_CATEGORY = 30; // caractere în numele unei categorii a grupului
export const MAX_WORD = 40, MAX_WORDS = 300; // caractere într-un cuvânt al grupului, cuvinte într-o categorie; ce era salvat dinainte rămâne
export const HOME_PODIUMS = 8; // peste atât, startul arată 7 podiumuri și „+N încă”
export const TIMERS = [0, 2, 3, 5]; // minute; 0 = fără cronometru

// short = cum apare pe ecranul de start
export const MODES = {
  clasic: { name: 'Clasic', line: 'Toți știu cuvântul. Impostorul, nu.' },
  diferit: { name: 'Cuvânt diferit', line: 'Unii primesc alt cuvânt. Poate chiar tu.' },
  unul: { name: 'Unul dintre noi', line: 'Secretul e cineva de la masă. De la 5 jucători.', min: 5 },
  tabere: { name: 'Două tabere', line: 'Două cuvinte, două echipe. Găsește-i pe ai tăi. De la 4 jucători.', min: 4 },
  surprinde: { name: 'Surprinde-ne', line: 'Jocul alege un mod și vă spune care.' },
};
// Cât de des vin rundele-surpriză, în procente; la „Personalizate”, settings.rate.
export const OFTEN = { rare: { name: 'Rare', p: 5 }, normale: { name: 'Normale', p: 10 }, dese: { name: 'Dese', p: 20 }, alt: { name: 'Personalizate' } };
export const TWIST_RATES = [5, 50, 5]; // Răsturnări de situație: cel mai rar, cel mai des, pasul, în procente
export const MAX_RATE = 30, CALM = 2; // CALM = rundele normale de la începutul serii
// Mesajele despre salvare, pe înțelesul jucătorilor.
export const ALERTS = {
  refuzat: 'Telefonul nu lasă jocul să țină minte gașca. Puteți juca, dar la închidere se pierde.', plin: 'Nu mai e loc pe telefon. Puteți juca, dar ultimele schimbări nu se salvează.', nou: 'Gașca a fost salvată de o versiune mai nouă a jocului. Ce schimbați acum nu se salvează.',
  stricat: 'Gașca salvată nu s-a putut citi. O luăm de la capăt.', reparat: 'O parte din ce era salvat s-a pierdut. Verificați gașca.', sters: 'Am șters tot de pe telefon.', nesters: 'Telefonul nu ne lasă să ștergem datele.',
};
export const HELPS = {
  categoria: { name: 'Categoria', short: 'cu categorie' },
  indiciu: { name: 'Un indiciu', short: 'cu indiciu' },
  nimic: { name: 'Nimic', short: 'fără ajutor' },
};

// Numai numele categoriilor. Cuvintele sunt în content.js. Identificatorii sunt stabili: ei se salvează.
export const CATEGORIES = [
  { id: 'mancare', name: 'Mâncare românească' }, { id: 'bloc', name: 'Viața la bloc' }, { id: 'scoala', name: 'Școală' }, { id: 'animale', name: 'Animale' }, { id: 'meserii', name: 'Meserii' },
  { id: 'casa', name: 'Lucruri din casă' }, { id: 'locuri', name: 'Locuri din România' }, { id: 'studentie', name: 'Studenție' }, { id: 'copilarie', name: 'Copilărie în România' }, { id: 'fotbal', name: 'Fotbal' },
  { id: 'muzica', name: 'Muzică' }, { id: 'internet', name: 'Internet' }, { id: 'vedete', name: 'Personalități românești' }, { id: 'penibil', name: 'Situații penibile' }, { id: 'petreceri', name: 'Petreceri și ieșiri' },
  { id: 'pat', name: 'La pat', rating: 18 }, { id: 'sexshop', name: 'Sex shop', rating: 18 }, { id: 'inhibitii', name: 'Fără inhibiții', rating: 18 }, { id: 'pahare', name: 'După câteva pahare', rating: 18 },
  { id: 'toxice', name: 'Relații toxice', rating: 18 }, { id: 'rusine', name: 'Rușinea maximă', rating: 18 }, { id: 'tinder', name: 'Tinder după miezul nopții', rating: 18 }, { id: 'limbaj', name: 'Limbaj fără perdea', rating: 18 },
  { id: 'gaming', name: 'Jocuri video' }, { id: 'societate', name: 'Jocuri de societate' }, { id: 'filme', name: 'Filme și seriale' },
  { id: 'lume', name: 'Mâncare din lume' }, { id: 'dulciuri', name: 'Dulciuri și băuturi' }, { id: 'zilnic', name: 'Locuri de zi cu zi' }, { id: 'tari', name: 'Țări și orașe' }, { id: 'sport', name: 'Sport și mișcare' },
  { id: 'tehnologie', name: 'Tehnologie' }, { id: 'haine', name: 'Haine și accesorii' }, { id: 'natura', name: 'Natură și vreme' }, { id: 'transport', name: 'Transport și drumuri' }, { id: 'traditii', name: 'Tradiții și sărbători' },
  { id: 'ghiseu', name: 'Acte și ghișee' }, { id: 'marci', name: 'Mărci și magazine' }, { id: 'meme', name: 'Meme-uri și TikTok' }, { id: 'birou', name: 'La birou' }, { id: 'personaje', name: 'Personaje și povești' },
  { id: 'artisti', name: 'Artiști internaționali' }, { id: 'vacante', name: 'Vacanțe' },
];
export const DEFAULT_CATEGORIES = ['mancare', 'bloc', 'scoala', 'animale', 'meserii'];
