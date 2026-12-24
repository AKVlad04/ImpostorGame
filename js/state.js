// Starea aplicației și trecerile permise între ecrane. Fără DOM și fără variabile globale.
import { CALM, DEFAULT_CATEGORIES } from './config.js';
import { emptyStats } from './stats.js';

// Din ce ecran se poate ajunge unde. O trecere nepermisă aruncă eroare, deci o greșeală de navigare se vede la primul test.
export const TRANSITIONS = {
  home: ['players', 'modes', 'categories', 'settings', 'help', 'handoff'],
  players: ['home', 'look', 'profile', 'club', 'wipe'], club: ['players', 'profile', 'wipe'], profile: ['players', 'club'], look: ['players'], modes: ['home'], categories: ['home', 'custom'], custom: ['categories', 'wipe'], settings: ['home', 'wipe'], wipe: ['settings', 'home', 'custom', 'categories', 'scores', 'players', 'club'], help: ['home'],
  handoff: ['reveal', 'pick', 'quit'], pick: ['handoff', 'discuss'], reveal: ['handoff', 'discuss', 'twist', 'quit'], twist: ['discuss', 'quit'],
  discuss: ['accuse', 'vote', 'pick', 'twist', 'quit'], vote: ['ballot', 'quit'], ballot: ['vote', 'tally', 'results', 'quit'], tally: ['vote', 'accuse', 'guess', 'results', 'quit'], accuse: ['accuse', 'guess', 'results', 'discuss'], guess: ['results', 'quit'],
  results: ['handoff', 'home', 'scores', 'votes'], votes: ['results', 'home'], scores: ['results', 'home', 'wipe'], quit: ['home', 'handoff', 'discuss', 'twist', 'vote', 'tally', 'accuse', 'guess'],
};
export const canGo = (from, to) => (TRANSITIONS[from] || []).includes(to);

export const initialState = () => ({
  screen: 'home',
  players: [], // prima pornire e goală
  nextSeat: 0,
  settings: { mode: 'clasic', help: 'categoria', categories: [...DEFAULT_CATEGORIES], impostors: 0, chaos: false, surprises: false, often: 'normale', rate: 15, know: false, retry: false, secret: false, named: false, score: false, timer: 0, twists: false, twistRate: 15, sound: true, volume: 40, tap: false, reduced: null, m18: false }, // reduced: null = ca telefonul; createApp pune valoarea
  nextCat: 1, // numărul următoarei categorii a grupului; crește mereu, ca un id șters să nu revină
  custom: [], // categoriile grupului: { id, name, own, words }
  history: {}, // cuvintele jucate, pe categorii (history.js)
  recent: {}, // ultimele cuvinte din ciclul trecut al fiecărei categorii, evitate la începutul celui nou
  pairs: { done: [], log: [] }, // perechile jucate la „Cuvânt diferit”, separat de cuvinte (engine/pairs.js)
  twists: { done: [], rest: false }, // răsturnările jucate în ciclul curent; rest = ultima rundă a avut una, deci următoarea nu are
  last: null, // categoria de runda trecută, cuvântul ei fiind ultimul din istoric; 'perechi' după „Cuvânt diferit” sau „Două tabere”
  starters: [], // cine a început ultimele trei runde, cel mai recent primul
  targets: [], // ultimele două persoane secrete de la „Unul dintre noi”, cea mai recentă prima
  lastMode: '', // modul rundei trecute, ca „Surprinde-ne” să nu-l aleagă iar
  calm: CALM, // câte runde normale mai trebuie terminate înainte de o surpriză
  scores: {}, // id → puncte, numai pentru seara asta
  scoredAt: 0, // ora ultimei runde terminate; scorul se uită la 12 ore după ea
  lastScored: '', // id-ul ultimei runde punctate: aceeași rundă nu dă puncte de două ori
  pairCount: {}, // câte perechi are fiecare categorie; tot de la motor
  soon: [], // moduri și opțiuni pe care motorul nu le are încă; createApp le ia de la el
  app: { install: '', offline: '', update: false, build: '' }, // instalarea, offline și actualizarea (pwa.js); nu se salvează
  stats: emptyStats(), // contoarele permanente pe jucător (stats.js)
  round: null, // runda în curs; se ține separat de gașcă și numai câteva ore (storage.js)
  saving: '', // de ce nu se salvează: 'plin', 'refuzat', 'nou'; '' = se salvează
  // Ce ține numai de interfață. alert = un mesaj despre salvare, arătat pe start până se pleacă de acolo. draft = ciorna editorului de personaj sau a unei categorii. ask = ce întreabă ecranul „Ștergem?”: { what, from }. picks = buletinul neconfirmat de la votul secret; nu ajunge niciodată în rundă sau pe telefon. note, editing, ask și picks se golesc la fiecare schimbare de ecran.
  ui: { note: '', alert: '', resumed: false, editing: null, ask: null, removed: null, draft: null, pickFor: 'next', back: null, picks: [], who: false, advanced: false, install: false, pid: null, from: 'players' },
});

export function createStore(state = initialState()) {
  const listeners = new Set();
  const set = patch => { state = { ...state, ...patch }; listeners.forEach(f => f(state)); };
  return {
    get: () => state,
    set,
    ui: patch => set({ ui: { ...state.ui, ...patch } }),
    settings: patch => set({ settings: { ...state.settings, ...patch } }),
    go(to, patch = {}, ui = {}) {
      if (!canGo(state.screen, to)) throw Error(`Trecere nepermisă: ${state.screen} → ${to}`);
      set({ ...patch, screen: to, ui: { ...state.ui, note: '', editing: null, ask: null, picks: [], alert: state.screen === 'home' ? '' : state.ui.alert, ...ui } });
    },
    subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
  };
}
