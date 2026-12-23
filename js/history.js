// Istoricul cuvintelor jucate în ciclul curent, separat pe categorii: { idCategorie: [cheie, …] }, cele mai vechi întâi. Numai forma și operațiile de bază;
// alegerea cuvântului și momentul în care o categorie se golește sunt ale motorului (M4.4), care pune rezultatul în stare cu store.set({ history }).
import { clean } from './players.js';

// Aceeași cheie în orice categorie: așa se vede că un cuvânt comun mai multor categorii a fost deja jucat.
export const wordKey = word => clean(word).toLocaleLowerCase('ro');
// cats = toate categoriile care conțin cuvântul
export const remember = (history, cats, word) => { const k = wordKey(word); return { ...history, ...Object.fromEntries(cats.map(c => [c, [...(history[c] || []).filter(x => x !== k), k]])) }; };
// După ce grupul își schimbă o categorie: rămân notate numai cuvintele care mai există în ea.
export const onlyWords = (history, cat, words) => { const keys = new Set(words.map(wordKey)); return history[cat] ? { ...history, [cat]: history[cat].filter(k => keys.has(k)) } : history; };
// Golește o singură categorie: începe un ciclu nou.
export const forget = (history, cat) => ({ ...history, [cat]: [] });
