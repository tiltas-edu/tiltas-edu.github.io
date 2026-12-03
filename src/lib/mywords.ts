// "My words": words the child tapped in task texts, reviewed with growing gaps (Leitner boxes).
// Pure helpers (tested in mywords.test.ts) plus thin localStorage wrappers, like progress.ts.
import { day } from './progress';

export interface MyWord {
  lemma: string;
  ru: string;
  en: string;
  /** 0 = new, each "I know it" moves one box up, "not yet" back to 0. */
  box: number;
  /** Local day (YYYY-MM-DD) from which the card is due again. */
  due: string;
  added: number;
}

/** Days until the next review after reaching a box: new today, then tomorrow, 3 days, a week, 3 weeks. */
export const GAPS = [0, 1, 3, 7, 21] as const;
export const LAST_BOX = GAPS.length - 1;
/** From this box on, the word counts as known. */
export const KNOWN_BOX = 3;

export function addDays(d: string, n: number) {
  const [y, m, dd] = d.split('-').map(Number);
  return day(new Date(y, m - 1, dd + n).getTime());
}

export function newWord(e: { lemma: string; ru: string; en: string }, now: number): MyWord {
  return { lemma: e.lemma, ru: e.ru, en: e.en, box: 0, due: day(now), added: now };
}

/** The card after one answer in a review. */
export function answer(w: MyWord, known: boolean, now: number): MyWord {
  const box = known ? Math.min(w.box + 1, LAST_BOX) : 0;
  // "Not yet" comes back tomorrow, not in the same session again and again.
  return { ...w, box, due: addDays(day(now), known ? GAPS[box] : 1) };
}

export const isDue = (w: MyWord, now: number) => w.due <= day(now);
export const isKnown = (w: MyWord) => w.box >= KNOWN_BOX;
export type Stage = 'new' | 'learning' | 'known';
export const stage = (w: MyWord): Stage => (isKnown(w) ? 'known' : w.box === 0 ? 'new' : 'learning');

/** Due cards, the oldest due first, then the ones added first. */
export const dueWords = (all: MyWord[], now: number) =>
  all.filter((w) => isDue(w, now)).sort((a, b) => a.due.localeCompare(b.due) || a.added - b.added);

// ---- Storage. Every access is wrapped: private mode or blocked storage simply remembers nothing.

const KEY = 'tiltas:words';
const key = (lemma: string) => lemma.toLowerCase();

export function loadWords(): Record<string, MyWord> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Record<string, MyWord>;
  } catch { /* nothing remembered */ }
  return {};
}

export function saveWords(all: Record<string, MyWord>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* nothing to remember */ }
  // Lets other islands on the page (and other tabs via "storage") update.
  try { window.dispatchEvent(new Event('tiltas:words')); } catch { /* no window in tests */ }
}

export const hasWord = (lemma: string) => key(lemma) in loadWords();

export function addWord(e: { lemma: string; ru: string; en: string }) {
  const all = loadWords();
  if (!all[key(e.lemma)]) all[key(e.lemma)] = newWord(e, Date.now());
  saveWords(all);
}

export function putWord(w: MyWord) {
  const all = loadWords();
  all[key(w.lemma)] = w;
  saveWords(all);
}

export function removeWord(lemma: string) {
  const all = loadWords();
  delete all[key(lemma)];
  saveWords(all);
}
