// Tap-a-word: the task text split into words, each with its dictionary entry when one is known.
// Built at build time per task, so a page ships only the words of its own text. Pure, tested in lookup.test.ts.
import type { RankedWord } from './pos';
import { LADDERS } from './units';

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
// A 5–6 letter noun or adjective loses only one letter in `stem`, so "bankas" missed "banko" and "sodas" missed
// "sodo". For these the base before -as / -is / -ys / -us also matches when the rest is a case ending of that same
// type, folded. Not any ending: "plotas" must not open "plotis", "kubas" not "kubeliai", "kuris" not "kur".
const CASES: Record<string, string[]> = {
  as: ['as', 'o', 'ui', 'a', 'u', 'e', 'ai', 'ams', 'us', 'ais', 'uose'],
  is: ['is', 'io', 'iui', 'i', 'iu', 'yje', 'iai', 'iams', 'ius', 'iais', 'iuose', 's', 'imi', 'ys', 'ims', 'imis', 'yse'],
  ys: ['ys', 'io', 'iui', 'i', 'iu', 'yje', 'y', 'iai', 'iams', 'ius', 'iais', 'iuose'],
  us: ['us', 'aus', 'ui', 'u', 'umi', 'uje', 'au', 'ums', 'umis', 'uose', 'i', 'ios', 'ias', 'ia', 'iam', 'iame', 'ioje', 'iems', 'iais'],
};
export const matches = (word: string, token: string) => {
  const a = fold(word);
  const b = fold(token);
  if (a.length < 5) return a === b;
  if (b.startsWith(stem(a))) return true;
  const type = a.length < 7 ? a.slice(-2) : '';
  return !!CASES[type] && b.startsWith(a.slice(0, -2)) && CASES[type].includes(b.slice(a.length - 2));
};

const WORD = /([\p{L}\p{M}]+)/u;

// A Lithuanian word that changes its ending ends in a vowel or -s (namas, upė, skaityti); one that ends in another
// consonant (vakar, dar, pas) never changes, so it matches only as written ("vakarą" is not "vakar").
const termMatches = (term: string, token: string) =>
  /[aąeęėiįyouųū]$|s$/i.test(term) ? matches(term, token) : fold(term) === fold(token);

// Lithuanian endings (folded), longest first: noun and adjective cases (also the definite "pirmasis" forms)
// and verb persons, tenses and participles. A word the textbooks used in other forms is still recognised
// as base + one of these, so "pirmasis", "gausime" and "metų" open "pirmas", "gauti" and "metai".
const ENDINGS = [
  // definite adjectives
  'iesiems', 'osioms', 'osiose', 'ajame', 'ajai', 'asis', 'osios', 'ojoje', 'ieji', 'ojo', 'ajam', 'aji', 'uoju', 'aja', 'asias', 'uju', 'oji', 'iuoju', 'esis',
  // verbs: future (after the base), conditional, imperative, participles, persons
  'sime', 'site', 'siu', 'si', 'čiau', 'tume', 'tumei', 'tum', 'tu', 'kime', 'kite', 'k', 'damas', 'dama', 'dami', 'antis', 'ant', 'ęs', 'usi', 'tas', 'ta', 'tos', 'ti', 'tis',
  'ame', 'ate', 'ome', 'ote', 'ime', 'ite', 'ėme', 'ėte', 'davo', 'dav',
  // nouns and adjectives
  'iuose', 'uose', 'omis', 'imis', 'ėmis', 'iams', 'ėms', 'oms', 'ams', 'ims', 'ėje', 'oje', 'yje', 'uje', 'iui', 'iai', 'ius', 'ais', 'ose', 'ėse', 'ims',
  'as', 'is', 'ys', 'us', 'ūs', 'ai', 'ei', 'ui', 'ės', 'os', 'io', 'iu', 'ių', 'ia', 'ią', 'au', 'ią',
  'a', 'ą', 'e', 'ė', 'ę', 'i', 'į', 'o', 'u', 'ų', 'y', 's', '',
].map((e) => fold(e)).filter((e, i, all) => all.indexOf(e) === i).sort((a, b) => b.length - a.length);

/** The word without its ending (folded), at least 3 letters long; null when nothing is left to compare. */
export function base(w: string) {
  const f = fold(w);
  const e = ENDINGS.find((x) => x && f.endsWith(x) && f.length - x.length >= 3);
  return e ? f.slice(0, f.length - e.length) : f.length >= 3 ? f : null;
}

/**
 * Bases of a ranked word: its dictionary form and every form seen in the textbooks, plus the future
 * stem of a verb ("gauti" → "gaus", "daryti" → "darys"; "piešti" → "pieš").
 */
export function bases(w: { lemma: string; forms: string[] }) {
  const out = new Set<string>();
  for (const f of [w.lemma, ...w.forms]) {
    const b = base(f);
    if (b) out.add(b);
  }
  const l = fold(w.lemma.toLowerCase());
  if (l.endsWith('ti') && l.length >= 5) {
    const v = l.replace(/tis?$/, '');
    out.add(/[sšzž]$/.test(v) ? v : `${v}s`);
  }
  return [...out];
}

const INFLECTED = new Set(['noun', 'verb', 'adj', 'num', 'pron']);

/** True when `token` is `b` followed by one known ending. */
const endsLike = (b: string, token: string) => {
  const t = fold(token);
  return t.startsWith(b) && ENDINGS.includes(t.slice(b.length));
};

// Units after a number ("20 cm", "3 h"): their Lithuanian names from the units ladder, plus money.
const UNITS = new Map<string, Entry>([
  ...Object.values(LADDERS).flat().map((u) => [u.sym.lt, { lemma: u.name.lt, ru: u.name.ru, en: u.name.en }] as [string, Entry]),
  ['ct', { lemma: 'centas', ru: 'цент', en: 'cent' }],
  ['Eur', { lemma: 'euras', ru: 'евро', en: 'euro' }],
  ['eur', { lemma: 'euras', ru: 'евро', en: 'euro' }],
]);

/** Unit and money words a tap can show (for the transfer dictionary). */
export const unitEntries = () => [...UNITS.values()];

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
  for (const w of words) for (const f of [...w.forms, w.lemma]) if (!byForm.has(f.toLowerCase())) byForm.set(f.toLowerCase(), w);
  // Bases of the ranked words, most frequent word first (the list is ranked), computed once per text.
  let byBase: [string, RankedWord][] | null = null;
  const guess = (token: string) => {
    // Only words that change their endings: adverbs, prepositions and the like match as written.
    byBase ??= words.filter((w) => INFLECTED.has(w.pos)).flatMap((w) => bases(w).map((b) => [b, w] as [string, RankedWord]));
    return byBase.find(([b]) => endsLike(b, token.toLowerCase()))?.[1];
  };
  const single = terms.filter((g) => WORD.test(g.lt) && g.lt.split(' / ')[0].replace(/\(.*?\)/g, '').trim().split(/\s+/).length === 1);
  const ranges = markRanges(text, keywords);

  const tokens: Token[] = [];
  let at = 0;
  let prev = '';
  for (const part of text.split(WORD)) {
    if (!part) continue;
    const tok: Token = { t: part };
    if (WORD.test(part)) {
      const f = byForm.get(part.toLowerCase());
      const g = f ? null : single.find((x) => termMatches(x.lt.split(' / ')[0].replace(/\(.*?\)/g, '').trim(), part));
      // A capitalised word inside a sentence is a name (Ugnė, Tomas): left as plain text.
      const before = text.slice(0, at).trimEnd();
      const name = /^\p{Lu}/u.test(part) && before !== '' && !/[.!?:„"«]$/.test(before);
      const unit = /\d\s*$/.test(prev) ? UNITS.get(part) : undefined;
      const r = f ?? (g || name || unit || part.length < 4 ? undefined : guess(part));
      if (f || r) tok.w = add({ lemma: (f ?? r)!.lemma, ru: (f ?? r)!.ru, en: (f ?? r)!.en, tasks: (f ?? r)!.tasks });
      else if (g) tok.w = add({ lemma: g.lt, ru: g.ru, en: g.en });
      else if (unit) tok.w = add(unit);
    }
    // A word is marked when it touches a keyword; the space inside "kiek atpigo" only when fully inside one.
    const end = at + part.length;
    if (ranges.some(([a, b]) => (tok.t.match(WORD) ? at < b && end > a : at >= a && end <= b))) tok.mark = true;
    tokens.push(tok);
    prev = part;
    at += part.length;
  }
  return { tokens, entries };
}
