// "One word changes it all" game: two task texts that differ in one word. Pure, tested in oneword.test.ts.
// src/data/one-word-pairs.json writes both texts as one: "4 lipdukais {daugiau|mažiau}".
type Tri = { ru: string; en: string };
export interface WordPair {
  id: string;
  /** Glossary whose words the texts use. */
  topic: string;
  lt: string;
  /** Numbers and units as they are said, like task-said.json; `{a|b}` when the words ask for different forms. */
  said?: string[][];
  tr: Tri;
  /** What each of the two words means. */
  gloss: Tri[];
  /** What the task means with each of them. */
  means: Tri[];
  /** A third meaning that fits neither. */
  trap: Tri;
}

export const ROUND = 5;
const SPLIT = /\{([^|}]*)\|([^|}]*)\}/;

/** The text with the first (0) or the second (1) word. */
export const variant = (text: string, n: 0 | 1) => text.replace(SPLIT, (_, a: string, b: string) => (n ? b : a));

/** The two words themselves. */
export const wordsOf = (text: string): [string, string] => {
  const m = text.match(SPLIT);
  if (!m) throw new Error(`No {a|b} in "${text}"`);
  return [m[1], m[2]];
};

/** The text cut into words to tap and what stands between them; `diff` marks the word that is not the same. */
export function pieces(text: string, n: 0 | 1): { t: string; word: boolean; diff: boolean }[] {
  const m = text.match(SPLIT)!;
  const cut = (s: string) => (s.match(/[\p{L}\d]+|[^\p{L}\d]+/gu) ?? []).map((t) => ({ t, word: /[\p{L}\d]/u.test(t), diff: false }));
  return [...cut(text.slice(0, m.index)), { t: m[n + 1], word: true, diff: true }, ...cut(text.slice(m.index! + m[0].length))];
}

/** The words for `spokenTask` that fit the first or the second text. */
export const saidOf = (p: Pick<WordPair, 'said'>, n: 0 | 1) => p.said?.map(([from, to]) => [from, variant(to, n)]);

export function shuffled<T>(list: T[], rnd: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Five pairs, none from the round before; `n` is the text whose meaning is asked (the other one is shown first). */
export function wordRound<T extends { id: string }>(items: T[], skip: string[] = [], rnd: () => number = Math.random): { item: T; n: 0 | 1 }[] {
  return shuffled(items.filter((x) => !skip.includes(x.id)), rnd).slice(0, ROUND).map((item) => ({ item, n: rnd() < 0.5 ? 0 : 1 }));
}
