// Tap-a-word: the task text split into words, each with its dictionary entry when one is known.
// Built at build time per task, so a page ships only the words of its own text. Pure, tested in lookup.test.ts.
import type { RankedWord } from './pos';

export interface Entry {
  /** Dictionary form ("būti") or the glossary term ("perimetras"). */
  lemma: string;
  ru: string;
  en: string;
  /** In how many real textbook tasks the word was met; absent for glossary-only words. */
  tasks?: number;
}
export interface Token {
  /** The text as written, a word or the spaces and signs between words. */
  t: string;
  /** Index into `entries` for a known word. */
  w?: number;
  /** Part of a highlighted keyword. */
  mark?: boolean;
}
export interface GlossaryTerm { lt: string; ru: string; en: string }

// Same matching as the "Words from the task" table: nasal letters folded, endings cut off long words.
export const fold = (s: string) => s.toLowerCase().replace(/[ąęįų]/g, (c) => ({ ą: 'a', ę: 'e', į: 'i', ų: 'u' })[c]!);
export const stem = (w: string) => w.slice(0, w.length >= 7 ? w.length - 2 : w.length >= 5 ? w.length - 1 : w.length);
export const matches = (word: string, token: string) => {
  const a = fold(word);
  const b = fold(token);
  return a.length < 5 ? a === b : b.startsWith(stem(a));
};

const WORD = /([\p{L}\p{M}]+)/u;

/** Character ranges of the keywords in the text (case-insensitive). */
function markRanges(text: string, keywords: string[]) {
  const out: [number, number][] = [];
  const low = text.toLowerCase();
  for (const k of keywords) {
    const kk = k.toLowerCase();
    if (!kk) continue;
    for (let i = low.indexOf(kk); i >= 0; i = low.indexOf(kk, i + kk.length)) out.push([i, i + kk.length]);
  }
  return out;
}

/**
 * Splits `text` into tokens. A word gets an entry from the frequency list when one of its forms is the word
 * as written, otherwise from a one-word glossary term that matches it (glossaries in priority order).
 */
export function tokenize(text: string, words: RankedWord[], terms: GlossaryTerm[], keywords: string[] = []) {
  const entries: Entry[] = [];
  const index = new Map<string, number>();
  const add = (e: Entry) => {
    const key = e.lemma.toLowerCase();
    if (!index.has(key)) index.set(key, entries.push(e) - 1);
    return index.get(key)!;
  };
  const byForm = new Map<string, RankedWord>();
  for (const w of words) for (const f of w.forms) if (!byForm.has(f.toLowerCase())) byForm.set(f.toLowerCase(), w);
  const single = terms.filter((g) => WORD.test(g.lt) && g.lt.split(' / ')[0].replace(/\(.*?\)/g, '').trim().split(/\s+/).length === 1);
  const ranges = markRanges(text, keywords);

  const tokens: Token[] = [];
  let at = 0;
  for (const part of text.split(WORD)) {
    if (!part) continue;
    const tok: Token = { t: part };
    if (WORD.test(part)) {
      const f = byForm.get(part.toLowerCase());
      if (f) tok.w = add({ lemma: f.lemma, ru: f.ru, en: f.en, tasks: f.tasks });
      else {
        const g = single.find((x) => matches(x.lt.split(' / ')[0].replace(/\(.*?\)/g, '').trim(), part));
        if (g) tok.w = add({ lemma: g.lt, ru: g.ru, en: g.en });
      }
    }
    // A word is marked when it touches a keyword; the space inside "kiek atpigo" only when fully inside one.
    const end = at + part.length;
    if (ranges.some(([a, b]) => (tok.t.match(WORD) ? at < b && end > a : at >= a && end <= b))) tok.mark = true;
    tokens.push(tok);
    at += part.length;
  }
  return { tokens, entries };
}
