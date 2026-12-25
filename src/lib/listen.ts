// "By ear" game: the child hears one of two look-alike words, says which one it was, then what it means.
// Pure (tested in listen.test.ts) plus a small localStorage wrapper.
import { pickRound } from './asked';

export interface Word { lt: string; ru: string; en: string }
export type Pair = [Word, Word];
export const pairId = (p: Pair) => p.map((w) => w.lt).join('-');

export interface Item {
  pair: Pair;
  /** Which of the two is said. */
  said: 0 | 1;
  /** The two words in the order they are shown. */
  shown: Word[];
  /** Meanings to pick from: of both words and of two others. */
  meanings: Word[];
}

export const ROUND = 8;

function shuffle<T>(xs: T[], rnd: () => number) {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A round: pairs not yet right at the first try come first. */
export function listenRound(pairs: Pair[], done: string[], rnd = Math.random): Item[] {
  const byId = new Map(pairs.map((p) => [pairId(p), p]));
  return pickRound([...byId.keys()], done, ROUND, rnd).map((id) => {
    const pair = byId.get(id)!;
    // Two other meanings, different from both words in each language, so only one answer is right.
    const others = shuffle(pairs.flat(), rnd).filter((w, i, all) =>
      pair.every((p) => p.ru !== w.ru && p.en !== w.en) && all.findIndex((x) => x.ru === w.ru || x.en === w.en) === i).slice(0, 2);
    return { pair, said: rnd() < 0.5 ? 0 : 1, shown: shuffle(pair, rnd), meanings: shuffle([...pair, ...others], rnd) };
  });
}

// ---- Storage: pairs right at the first try. Every access is wrapped.

const KEY = 'tiltas:listen';

export function loadListen(): string[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : [];
  } catch { return []; }
}

export function saveListen(ids: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* nothing to remember */ }
}

export function markListen(id: string) {
  const all = loadListen();
  if (!all.includes(id)) saveListen([...all, id]);
}

export function clearListen() {
  try { localStorage.removeItem(KEY); } catch { /* nothing remembered */ }
}
