// Reguli pure de care are nevoie interfața. Împărțirea rolurilor, alegerea cuvintelor și punctele sunt ale motorului (M4.4).
import { CATEGORIES, OFTEN } from './config.js';

export const maxImpostors = n => n >= 14 ? 5 : n >= 11 ? 4 : n >= 8 ? 3 : n >= 5 ? 2 : 1;
export const suggestedImpostors = n => n >= 16 ? 4 : n >= 11 ? 3 : n >= 7 ? 2 : 1;
// chosen = 0 înseamnă „cât se potrivește”
export const impostorCount = (chosen, n) => chosen ? Math.min(chosen, maxImpostors(n)) : suggestedImpostors(n);

// Haosul are sens numai când sunt cel puțin două numere posibile. Preferința rămâne salvată și când nu se aplică.
export const chaosOn = (s, n) => s.chaos && maxImpostors(n) > 1;
// De ce nu se aplică acum „Impostorii se cunosc”, sau ''. mode = modul ales; k = câți impostori sunt.
export const strangers = (s, n, k = impostorCount(s.impostors, n), mode = s.mode) => mode === 'tabere' ? 'La „Două tabere” nu există impostori.' : mode === 'diferit' ? 'Nu merge la „Cuvânt diferit”: acolo nimeni nu-și știe rolul.' : chaosOn(s, n) ? 'Nu merge cu Haos: ar afla câți sunt.' : k < 2 ? 'De la doi impostori în sus.' : '';

export const RETRY_FROM = 3; // „A doua acuzație”: de la câți impostori
export const surpriseRate = s => OFTEN[s.often].p ?? s.rate;
// Ce surprize se potrivesc acum: 'toti', 'nimeni', 'indicii'. Haosul le exclude pe primele două: acolo numărul se spune la vot. Indiciile contradictorii n-au rost dacă impostorul nu primește de obicei un indiciu.
export function surpriseKinds(state, n, mode, k) {
  if (mode === 'tabere') return []; const s = state.settings, group = n >= 4 && !chaosOn(s, n), know = s.know && !strangers(s, n, k, mode);
  return [group && mode !== 'diferit' && !know && 'toti', group && 'nimeni', mode === 'clasic' && s.help === 'indiciu' && k > 1 && chosenCategories(state).some(c => !c.own) && 'indicii'].filter(Boolean);
}

// Categoriile care se pot vedea: ale grupului întâi, apoi cele permise de filtrul 18+.
export const visibleCategories = ({ settings: s, custom }) => [...custom, ...CATEGORIES.filter(c => !c.rating || s.m18)];
export const categoryIds = custom => [...custom, ...CATEGORIES].map(c => c.id);
export const chosenCategories = state => visibleCategories(state).filter(c => state.settings.categories.includes(c.id));
export const usesCategories = mode => mode === 'clasic' || mode === 'diferit' || mode === 'tabere' || mode === 'surprinde';
export const usesPairs = mode => mode === 'diferit' || mode === 'tabere';
