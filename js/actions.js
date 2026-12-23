// Ce face fiecare buton (data-do="acțiune:argument") și fiecare formular (data-form). Schimbă numai starea; ecranele se redesenează singure.
import { enc, fix, random } from './characters/catalog.js';
import { change, checkName, clean, isFull, missing, move, newPlayer, present } from './players.js';
import { chosenCategories, impostorCount, usesCategories, visibleCategories } from './rules.js';
import { accuse, begin, found, giveTo, isGroup, isSpecial } from './round.js';
import { onlyWords, wordKey } from './history.js';
import { freshScores } from './storage.js';
import { CATEGORIES, MAX_CATEGORY, MAX_PLAYERS, MAX_RATE, MODES } from './config.js';

export function createActions(store, { engine, pwa, query, center, wipe }) {
  const S = store.get, draft = patch => store.ui({ draft: { ...S().ui.draft, ...patch } });
  const player = id => S().players.find(p => p.id === id);
  // Figurina tresare când primește ceva nou.
  function react(hat) {
    const f = query('.ed-fig'); if (!f || S().settings.reduced) return; f.getAnimations().forEach(a => a.cancel());
    f.animate(hat ? [{ transform: 'translateY(-9%) scale(.97,1.04)' }, { transform: 'scale(1.05,.94)', offset: .55 }, { transform: 'none' }] : [{ transform: 'scale(1.05,.95)' }, { transform: 'scale(.98,1.02)', offset: .5 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
  }
  function finish(round) {
    const s = S(), now = Date.now(), add = s.settings.score && round.id !== s.lastScored ? engine.points(round) : {}, scores = { ...freshScores(s, now) };
    for (const [id, n] of Object.entries(add)) scores[id] = (scores[id] || 0) + n;
    store.go('results', { round: { ...round, won: add }, scores, scoredAt: now, lastScored: round.id, ...(isSpecial(round) ? {} : { calm: Math.max(0, s.calm - 1) }) }); // numai rundele normale duse la capăt scad pauza
  }
  const A = {
    go(to) { const { screen, round } = S(), at = x => screen === x || to === x; store.go(to, to === 'home' ? { round: null } : round && at('accuse') ? { round: { ...round, sel: to === 'accuse' ? found(round) : null } } : {}); }, // lista de la acuzație trăiește în rundă, ca să se poată relua
    // Runda: verifică întâi ce lipsește și duce acolo.
    start() {
      const s = S(), few = missing(s.players, s.settings.mode);
      if (few) return store.go('players', {}, { note: few });
      if (s.soon.includes(s.settings.mode)) return store.go('modes', {}, { note: `„${MODES[s.settings.mode].name}” nu e gata încă. Alegeți Clasic.` }); // niciodată alt mod pe ascuns
      const none = usesCategories(s.settings.mode) && !chosenCategories(s).length, d = none && s.settings.mode !== 'surprinde' ? null : engine.deal(s); // „Surprinde-ne” poate alege și un mod fără categorii
      if (!d) return none ? store.go('categories', {}, { note: 'Alege cel puțin o categorie.' }) : store.go('categories', {}, { note: s.settings.mode === 'diferit' ? '' : 'Categoriile alese nu au cuvinte. Alegeți alta.' }); // la „Cuvânt diferit”, ecranul spune singur de ce
      const { round, ...rest } = d; store.go('handoff', { ...rest, round: begin(round) }); // runda și istoricul, într-o singură schimbare de stare
    },

    // Setări
    toggle(k) { const s = S().settings; store.settings({ [k]: !s[k], ...(k === 'chaos' && !s.chaos ? { impostors: 0 } : {}) }); },
    fold: k => store.ui({ [k]: !S().ui[k] }),
    mode: mode => store.settings({ mode }),
    help: help => store.settings({ help }),
    often: often => store.settings({ often }),
    rate(v) { const rate = Math.min(MAX_RATE, Math.max(1, Math.round(v))); if (rate !== S().settings.rate) store.settings({ rate }); },
    timer: n => store.settings({ timer: Number(n) }),
    impostors: n => store.settings({ impostors: Number(n), chaos: false }),
    cat(id) { const l = S().settings.categories; store.ui({ note: '' }); store.settings({ categories: l.includes(id) ? l.filter(x => x !== id) : [...l, id] }); },
    allCats() { const v = visibleCategories(S()).map(c => c.id), l = S().settings.categories; store.ui({ note: '' }); store.settings({ categories: v.every(id => l.includes(id)) ? [] : v }); },

    // Categoriile grupului. Ciorna: { id, name, text } = ce e scris acum în formular; words = lista verificată, gata de salvat.
    editCat(id) { const c = S().custom.find(x => x.id === id); if (c) store.go('custom', {}, { draft: { id, name: c.name, text: c.words.join('\n') } }); }, // cele ale jocului nu sunt în custom, deci nu se pot deschide
    cancelCat: () => store.go('categories', {}, { draft: null }),
    saveCat: () => keepCategory(store),
    removeCat() {
      const s = S(), { id } = s.ui.draft, without = ({ [id]: _, ...rest }) => rest, next = { custom: s.custom.filter(c => c.id !== id), history: without(s.history), recent: without(s.recent), settings: { ...s.settings, categories: s.settings.categories.filter(x => x !== id) } };
      store.go('categories', next, { draft: null, note: chosenCategories({ ...s, ...next }).length ? '' : 'Alege cel puțin o categorie.' });
    },
    // Întrebarea dinaintea unei ștergeri: what = 'categorie', 'cuvinte' sau 'scor'. unask se întoarce de unde s-a plecat.
    ask(what) { const f = what === 'categorie' && query('[data-form=custom]'); store.go('wipe', {}, { ask: { what, from: S().screen }, ...(f ? { draft: { ...S().ui.draft, name: f.name.value, text: f.words.value } } : {}) }); },
    unask: () => store.go(S().ui.ask?.from || 'settings'),

    // Aplicația: iPhone-ul nu are o fereastră de instalare, deci acolo se desfac instrucțiunile
    install() { S().app.install === 'ios' ? store.ui({ install: !S().ui.install }) : pwa.install(); },
    async update() { if (S().screen === 'home' && !await pwa.update()) store.ui({ note: 'Închideți celelalte ferestre cu jocul, apoi încercați din nou.' }); },

    // Gașca
    present(id) { store.set({ players: change(S().players, id, { present: !player(id).present }), ui: { ...S().ui, note: '' } }); },
    edit(id) { store.ui({ editing: id, note: '' }); const i = query('[data-edit]'); i?.focus(); i?.select(); },
    remove(id) { const s = S(), at = s.players.findIndex(p => p.id === id); store.set({ players: s.players.filter(p => p.id !== id), ui: { ...s.ui, note: '', editing: null, removed: { player: s.players[at], at } } }); query('[data-do=undo]')?.focus({ preventScroll: true }); },
    undo() { const s = S(), r = s.ui.removed; if (!r) return; store.set({ players: s.players.toSpliced(r.at, 0, r.player), ui: { ...s.ui, removed: null } }); },
    up: id => store.set({ players: move(S().players, id, -1) }),
    down: id => store.set({ players: move(S().players, id, 1) }),

    // Editorul lucrează pe o ciornă.
    look(id) { store.go('look', {}, { draft: { id, ch: player(id).character, tab: 'hat', note: '', up: false } }); },
    edTab(tab) { draft({ tab, note: '', up: tab === 'eyes' }); center(); },
    edUp: () => draft({ up: !S().ui.draft.up }),
    edSet(v) { const [k, x] = v.split('='), f = fix({ ...S().ui.draft.ch, [k]: x }, k); draft({ ch: f.ch, note: f.dropped.length ? 'Am scos ' + f.dropped.map(([what, why]) => `„${what}”: ${why}`).join(', ') + '.' : '' }); react(k === 'hat'); },
    edRandom() { draft({ ch: random(), note: '' }); react(true); },
    edReset() { const p = player(S().ui.draft.id); draft({ ch: p.original || p.character, note: '' }); react(true); },
    edSave() {
      const { id, ch } = S().ui.draft, p = player(id), twin = S().players.find(x => x !== p && enc(x.character) === enc(ch));
      if (twin) return draft({ note: twin.name + ' arată exact la fel. Schimbă măcar un lucru.' });
      store.go('players', { players: change(S().players, id, { character: ch, original: p.original || p.character }) }, { draft: null });
    },
    edCancel: () => store.go('players', {}, { draft: null }),

    // Runda
    im: () => store.go('reveal'),
    notMe() { const r = S().round; if (!r.seen[r.turn]) store.go('handoff'); },
    other: () => store.go('pick', {}, { pickFor: 'next' }),
    forgot: () => store.go('pick', {}, { pickFor: 'forgot' }),
    turn: id => store.go('handoff', { round: giveTo(S().round, id, S().ui.pickFor) }),
    discuss: round => store.go('discuss', { round: { ...round, timerEnd: round.timerEnd || (S().settings.timer && Date.now() + S().settings.timer * 60000) } }),
    // La un singur impostor alegerea se mută; la mai mulți se adună, iar cine e ales iese numai atins din nou.
    sel(id) {
      const { round } = S(), { k } = round, sel = round.sel || []; if (round.first?.includes(id)) return; // la a doua acuzație, cei deja spuși nu se mai mișcă
      const alone = k === 1 || isGroup(id) || isGroup(sel[0]), full = !alone && sel.length === k && !sel.includes(id);
      store.set({ round: { ...round, sel: sel.includes(id) ? sel.filter(x => x !== id) : alone ? [id] : full ? sel : [...sel, id] }, ui: { ...S().ui, note: full ? `Ați ales deja ${k}. Scoateți întâi pe cineva.` : '' } });
    },
    // O atingere întârziată, de pe un ecran plecat, nu mai face nimic: runda se termină o singură dată.
    accuse() { const s = S(), l = s.round?.sel || []; if (s.screen !== 'accuse' || !isGroup(l[0]) && l.length !== s.round.k) return; const [round, to] = accuse(s.round, l); to === 'results' ? finish(round) : store.go(to, { round }); if (to === 'accuse') query('header')?.scrollIntoView(); },
    skip() { if (S().screen === 'accuse') finish(accuse(S().round, [])[0]); },
    guess(outcome) { if (S().screen === 'guess') finish({ ...S().round, outcome }); },
    quit: () => store.go('quit', {}, { back: S().screen, resumed: false }),
    stay() { const b = S().ui.back; store.go(b === 'reveal' ? 'handoff' : b); },
    leave: () => store.go('home', { round: null }),
    wipe, // șterge datele jocului de pe telefon
    resetScore: () => store.go(S().ui.ask.from, { scores: {}, scoredAt: 0 }),
  };
  return A;
}

const unique = words => { const seen = new Set(); return words.filter(w => !seen.has(wordKey(w)) && seen.add(wordKey(w))); }; // „Cort” și „cort” sunt același cuvânt

// Pune ciorna verificată în locul categoriei: același id, același loc, istoricul cuvintelor rămase.
function keepCategory(store) {
  const s = store.get(), { id, name, words } = s.ui.draft;
  store.go('categories', { custom: s.custom.map(c => c.id === id ? { ...c, name, words } : c), history: onlyWords(s.history, id, words) }, { draft: null });
}

export function createForms(store, { query }) {
  const S = store.get, say = note => store.ui({ note });
  return {
    add(f) {
      const s = S(), name = clean(f.name.value), { error, warn = '' } = isFull(s.players) ? { error: `Cel mult ${MAX_PLAYERS} de jucători.` } : checkName(s.players, name);
      if (error) store.ui({ note: error, removed: null });
      else { store.set({ players: [...s.players, newPlayer(s.players, name, s.nextSeat)], nextSeat: s.nextSeat + 1, ui: { ...s.ui, note: warn, removed: null } }); f.name.value = ''; }
      f.name.focus(); // câmpul rămâne gata pentru următorul nume
    },
    rename(f) {
      const s = S(), id = s.ui.editing, name = clean(f.name.value), { error, warn = '' } = checkName(s.players, name, id); if (error) return say(error);
      store.set({ players: change(s.players, id, { name }), ui: { ...s.ui, editing: null, note: warn } }); query(`[data-do="edit:${id}"]`)?.focus({ preventScroll: true });
    },
    custom(f) {
      const s = S(), old = s.custom.find(c => c.id === s.ui.draft?.id), name = clean(f.name.value), words = unique(f.words.value.split('\n').map(clean).filter(Boolean));
      if (!name) return say('Dă-i un nume categoriei.'); if ([...name].length > MAX_CATEGORY) return say(`Numele are cel mult ${MAX_CATEGORY} de caractere.`); if ([...s.custom, ...CATEGORIES].some(c => c !== old && wordKey(c.name) === wordKey(name))) return say(`Există deja „${name}”.`);
      if (words.length < 3) return say('Scrie cel puțin 3 cuvinte, câte unul pe rând.');
      if (old) {
        store.ui({ draft: { id: old.id, name, text: f.words.value, words } });
        return words.length < old.words.length ? store.go('wipe', {}, { ask: { what: 'cuvinte', from: 'custom' } }) : keepCategory(store); // un cuvânt înlocuit cu altul e o corectură, nu o ștergere
      }
      const id = 'u' + s.nextCat;
      store.go('categories', { nextCat: s.nextCat + 1, custom: [{ id, name, own: true, words }, ...s.custom], settings: { ...s.settings, categories: [...s.settings.categories, id] } });
    },
  };
}
