// Ce face fiecare buton (data-do="acțiune:argument") și fiecare formular (data-form). Schimbă numai starea; ecranele se redesenează singure.
import { enc, fix, random } from './characters/catalog.js';
import { change, checkName, clean, isFull, missing, move, newPlayer, present } from './players.js';
import { chosenCategories, usesCategories, usesPairs, visibleCategories } from './rules.js';
import { accuse, begin, found, giveTo, isGroup, isSpecial } from './round.js';
import { pickTeam, teamPicks } from './teams.js';
import { twistDue } from './twists.js';
import { decided, openVote, places, summary, vote } from './vote.js';
import { onlyWords, wordKey } from './history.js';
import { freshScores } from './storage.js';
import { emptyStats, record } from './stats.js';
import { CATEGORIES, MAX_CATEGORY, MAX_PLAYERS, MAX_RATE, MAX_WORD, MAX_WORDS, MODES, TWIST_RATES } from './config.js';

export function createActions(store, { engine, pwa, query, center, wipe }) {
  const S = store.get, draft = patch => store.ui({ draft: { ...S().ui.draft, ...patch } });
  const player = id => S().players.find(p => p.id === id);
  // Figurina tresare când primește ceva nou.
  function react(kind) {
    const f = query('.ed-fig'); if (!f || S().settings.reduced) return; f.getAnimations().forEach(a => a.cancel());
    f.animate(kind === 'acc' ? [{ transform: 'rotate(-2.5deg)' }, { transform: 'rotate(2deg)', offset: .4 }, { transform: 'rotate(-1deg)', offset: .7 }, { transform: 'none' }] : kind === 'hat' ? [{ transform: 'translateY(-9%) scale(.97,1.04)' }, { transform: 'scale(1.05,.94)', offset: .55 }, { transform: 'none' }] : [{ transform: 'scale(1.05,.95)' }, { transform: 'scale(.98,1.02)', offset: .5 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
  }
  function finish(round) {
    const s = S(), now = Date.now(), add = s.settings.score && round.id !== s.lastScored ? engine.points(round) : {}, scores = { ...freshScores(s, now) };
    for (const [id, n] of Object.entries(add)) scores[id] = (scores[id] || 0) + n;
    const teams = round.mode === 'tabere', said = round.vote && { tally: teams ? round.named ? {} : null : summary(round), ...(round.named ? {} : { vote: null }) }; // fără „cine pe cine”, după verdict rămân numai totalurile
    store.go('results', { round: { ...round, ...said, won: add }, scores, scoredAt: now, lastScored: round.id, ui: { ...s.ui, who: false }, stats: record(s.stats, round), ...(isSpecial(round) ? {} : { calm: Math.max(0, s.calm - 1) }), ...(round.twist || !s.twists.rest ? {} : { twists: { ...s.twists, rest: false } }) }); // numai rundele normale duse la capăt scad pauza
  }
  // La un singur loc alegerea se mută; la mai multe se adună, iar cine e ales iese numai atins din nou. Întoarce [lista, mesaj].
  function toggled(sel, id, k) {
    const alone = k === 1 || !player(id) || !player(sel[0]), full = !alone && sel.length === k && !sel.includes(id); // ce nu e jucător („Toți”, „Nimeni”, „Mă abțin”) stă singur
    return [sel.includes(id) ? sel.filter(x => x !== id) : alone ? [id] : full ? sel : [...sel, id], full ? `Ați ales deja ${k}. Scoateți întâi pe cineva.` : ''];
  }
  function settle(l) { const [round, to] = accuse(S().round, l); to === 'results' ? finish(round) : store.go(to, { round }); if (to === 'accuse') query('header')?.scrollIntoView(); }
  // Scoate jucătorul cu tot cu contoarele; „Adu înapoi” le pune la loc.
  function drop(id) {
    const s = S(), at = s.players.findIndex(p => p.id === id), without = t => { const { [id]: _, ...players } = t.players; return t.players[id] ? { ...t, players } : t; };
    store.set({ players: s.players.filter(p => p.id !== id), stats: without(s.stats), ui: { ...s.ui, note: '', editing: null, removed: { player: s.players[at], at, stats: s.stats.players[id] } } }); query('[data-do=undo]')?.focus({ preventScroll: true });
  }
  const A = {
    go(to) { const { screen, round } = S(), at = x => screen === x || to === x; store.go(to, to === 'home' ? { round: null } : round && at('accuse') ? { round: { ...round, sel: to === 'accuse' ? found(round) : null } } : {}); }, // lista de la acuzație trăiește în rundă, ca să se poată relua
    // Runda: verifică întâi ce lipsește și duce acolo.
    start() {
      const s = S(), few = missing(s.players, s.settings.mode);
      if (few) return store.go('players', {}, { note: few });
      if (s.soon.includes(s.settings.mode)) return store.go('modes', {}, { note: `„${MODES[s.settings.mode].name}” nu e gata încă. Alegeți Clasic.` }); // niciodată alt mod pe ascuns
      const none = usesCategories(s.settings.mode) && !chosenCategories(s).length, d = none && s.settings.mode !== 'surprinde' ? null : engine.deal(s); // „Surprinde-ne” poate alege și un mod fără categorii
      if (!d) return none ? store.go('categories', {}, { note: 'Alege cel puțin o categorie.' }) : store.go('categories', {}, { note: usesPairs(s.settings.mode) ? '' : 'Categoriile alese nu au cuvinte. Alegeți alta.' }); // la modurile cu perechi, ecranul spune singur de ce
      const { round, ...rest } = d; store.go('handoff', { ...rest, round: { ...begin(round), ...(s.settings.secret || round.mode === 'tabere' ? { secret: true, named: s.settings.named } : {}) } }); // felul votului se hotărăște aici și nu se mai schimbă; runda și istoricul, într-o singură schimbare de stare
    },

    // Setări
    toggle(k) { const s = S().settings; store.settings({ [k]: !s[k], ...(k === 'chaos' && !s.chaos ? { impostors: 0 } : {}) }); },
    fold: k => store.ui({ [k]: !S().ui[k] }),
    mode: mode => store.settings({ mode }),
    help: help => store.settings({ help }),
    often: often => store.settings({ often }),
    rate(v) { const rate = Math.min(MAX_RATE, Math.max(1, Math.round(v))); if (rate !== S().settings.rate) store.settings({ rate }); },
    twistRate(v) { const [min, max, step] = TWIST_RATES, n = Math.min(max, Math.max(min, Math.round(v / step) * step)); if (n !== S().settings.twistRate) store.settings({ twistRate: n }); },
    volume(v) { const n = Math.min(100, Math.max(0, Math.round(v))); if (n !== S().settings.volume) store.settings({ volume: n }); },
    timer: n => store.settings({ timer: Number(n) }),
    ballot: how => store.settings({ secret: how === 'secret' }),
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
    // Cine are statistici se scoate numai după o întrebare.
    remove(id) { if (S().stats.players[id]) return store.go('wipe', {}, { ask: { what: 'jucator', from: 'players', id } }); drop(id); },
    removeSure() { const { id } = S().ui.ask; store.go('players'); drop(id); },
    profile: id => store.go('profile', {}, { pid: id, from: S().screen }),
    resetStats: () => store.go('club', { stats: { ...emptyStats(), last: S().stats.last } }),
    undo() { const s = S(), r = s.ui.removed; if (!r) return; const back = (t, c) => c ? { ...t, players: { ...t.players, [r.player.id]: c } } : t; store.set({ players: s.players.toSpliced(r.at, 0, r.player), stats: back(s.stats, r.stats), ui: { ...s.ui, removed: null } }); },
    up: id => store.set({ players: move(S().players, id, -1) }),
    down: id => store.set({ players: move(S().players, id, 1) }),

    // Editorul lucrează pe o ciornă.
    look(id) { store.go('look', {}, { draft: { id, ch: player(id).character, tab: 'hat', note: '', up: false } }); },
    edTab(tab) { draft({ tab, note: '', up: tab === 'eyes' }); center(); },
    edUp: () => draft({ up: !S().ui.draft.up }),
    edSet(v) { const [k, x] = v.split('='), f = fix({ ...S().ui.draft.ch, [k]: x }, k); draft({ ch: f.ch, note: f.dropped.length ? 'Am scos ' + f.dropped.map(([what, why]) => `„${what}”: ${why}`).join(', ') + '.' : '' }); react(k === 'body' || k === 'color' ? '' : k === 'hat' ? k : 'acc'); },
    edRandom() { draft({ ch: random(), note: '' }); react('hat'); },
    edReset() { const p = player(S().ui.draft.id); draft({ ch: p.original || p.character, note: '' }); react('hat'); },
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
    // Turul de indicii și răsturnarea lui. „Am terminat turul” arată la fel și când nu urmează nimic. După carte, cronometrul o ia de la capăt: începe un tur.
    tour() { const { round: r, screen } = S(); if (screen !== 'discuss' || !r.tour) return; const round = { ...r, tour: false }; twistDue(round) ? store.go('twist', { round }) : store.set({ round }); },
    turned() { const { round: r, screen } = S(); if (screen === 'twist') A.discuss({ ...r, twist: { ...r.twist, seen: true }, timerEnd: 0 }); },
    discuss: round => twistDue(round) ? store.go('twist', { round }) : store.go('discuss', { round: { ...round, timerEnd: round.timerEnd || (S().settings.timer && Date.now() + S().settings.timer * 60000) } }),
    sel(id) {
      const { round } = S(); if (round.first?.includes(id)) return; // la a doua acuzație, cei deja spuși nu se mai mișcă
      const [sel, note] = toggled(round.sel || [], id, round.k); store.set({ round: { ...round, sel }, ui: { ...S().ui, note } });
    },
    // O atingere întârziată, de pe un ecran plecat, nu mai face nimic: runda se termină o singură dată.
    accuse() { const s = S(), l = s.round?.sel || []; if (s.screen !== 'accuse' || !isGroup(l[0]) && l.length !== s.round.k) return; settle(l); },
    skip() { if (S().screen === 'accuse') finish(accuse(S().round, [])[0]); },
    // Votul secret: predare → buletin → predare… → ce a ieșit. Din buletin nu pleacă nimic înainte de „Votează”.
    vote() { const { round } = S(); store.go('vote', { round: round.vote ? round : openVote(round) }); },
    booth: () => store.go('ballot'),
    unbooth: () => store.go('vote'),
    mark(id) { const { ui, round } = S(), [picks, note] = toggled(ui.picks, id, places(round)); store.ui({ picks, note: note && `Ai ales deja ${places(round)}. Scoate întâi pe cineva.` }); },
    cast() {
      const { screen, ui: { picks }, round: r } = S();
      if (screen === 'ballot' && r.mode === 'tabere') { if (!teamPicks(r.order.length).includes(picks.length)) return; const round = pickTeam(r, picks); return round.outcome ? finish(round) : store.go('vote', { round }); }
      const none = picks[0] === 'abtin'; if (screen !== 'ballot' || !none && !isGroup(picks[0]) && picks.length !== places(r)) return;
      const round = vote(r, none ? [] : picks, engine.draw); store.go(decided(round) ? 'tally' : 'vote', { round });
    },
    verdict() { const { screen, round } = S(); if (screen === 'tally' && round.vote.ids) settle(round.vote.ids); },
    // Un rezultat lăsat deschis peste noapte: voturile pleacă după același termen ca runda.
    expire(ttl) { const { round, scoredAt, screen } = S(); if (!round?.outcome || !round.tally || Date.now() - scoredAt < ttl) return; if (screen === 'votes') store.go('results'); store.set({ round: { ...round, vote: null, tally: null } }); },
    guess(outcome) { if (S().screen === 'guess') finish({ ...S().round, outcome }); },
    quit: () => store.go('quit', {}, { back: S().screen, resumed: false }),
    stay() { const b = S().ui.back; store.go({ reveal: 'handoff', ballot: 'vote' }[b] || b); },
    leave: () => store.go('home', { round: null }),
    // Datele jocului, într-un fișier pe care jocul nou îl citește (Setări → „Adu datele din jocul vechi”). Nu se trimite și nu se șterge nimic.
    async mutare() {
      const read = k => localStorage.getItem('impostor.' + k), file = new File([JSON.stringify({ impostor: 1, date: read('date'), statistici: read('statistici') })], 'impostor-date.json', { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; } // pe iPhone: „Salvează în Fișiere”; aplicația instalată nu poate descărca altfel
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    },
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
      if (!name) return say('Dă-i un nume categoriei.'); if ([...name].length > MAX_CATEGORY) return say(`Numele are cel mult ${MAX_CATEGORY} de caractere.`); if (!(old && wordKey(old.name) === wordKey(name)) && [...s.custom, ...CATEGORIES].some(c => wordKey(c.name) === wordKey(name))) return say(`Există deja „${name}”.`);
      if (words.length < 3) return say('Scrie cel puțin 3 cuvinte, câte unul pe rând.');
      const had = new Set(old?.words), long = words.find(w => [...w].length > MAX_WORD && !had.has(w)); if (long) return say(`„${[...long].slice(0, 24).join('')}…” e prea lung. Cel mult ${MAX_WORD} de caractere pe rând.`); // ce era salvat dinainte rămâne cum e
      if (words.length > Math.max(MAX_WORDS, had.size)) return say(`Cel mult ${MAX_WORDS} de cuvinte într-o categorie. Acum sunt ${words.length}.`);
      if (old) {
        store.ui({ draft: { id: old.id, name, text: f.words.value, words } });
        return words.length < old.words.length ? store.go('wipe', {}, { ask: { what: 'cuvinte', from: 'custom' } }) : keepCategory(store); // un cuvânt înlocuit cu altul e o corectură, nu o ștergere
      }
      const id = 'u' + s.nextCat;
      store.go('categories', { nextCat: s.nextCat + 1, custom: [{ id, name, own: true, words }, ...s.custom], settings: { ...s.settings, categories: [...s.settings.categories, id] } });
    },
  };
}
