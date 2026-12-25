// "Recall by letters" game: the meaning is shown, the child recalls the Lithuanian word and builds it from tiles.
// The first letter is given: recalling with a cue works better for children than an empty line.
// Pure, tested in spell.test.ts. Nothing is stored here: a word of "My words" that was due moves its own card.
import { dueWords, type MyWord } from './mywords';

export interface SpellWord { lt: string; ru: string; en: string }
export interface Item extends SpellWord {
  /** The parts of the word in order; the first one is given. */
  parts: string[];
  /** Tiles to tap: the other parts and up to two that look alike (e / ė, s / š), mixed. */
  tiles: string[];
}

export const ROUND = 6;
/** Longer words are built from pairs of letters, so a word never takes too many taps. */
const LONG = 8;

type Rnd = () => number;
function shuffle<T>(xs: readonly T[], rnd: Rnd) {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** One word of 4–14 letters: no brackets, spaces or "a / b". */
export const canSpell = (lt: string) => /^\p{L}{4,14}$/u.test(lt.normalize('NFC'));

export function split(lt: string): string[] {
  const letters = [...lt.normalize('NFC')];
  if (letters.length <= LONG) return letters;
  const out: string[] = [];
  for (let i = 0; i < letters.length; i += 2) out.push(letters.slice(i, i + 2).join(''));
  // No single letter left alone at the end: "aukš-ti-s" -> "aukš-tis".
  if (out[out.length - 1].length === 1) out.push(out.splice(-2).join(''));
  return out;
}

// Letters a child mixes up when writing Lithuanian.
const ALIKE = ['aą', 'eęė', 'iįy', 'uųū', 'sš', 'zž', 'cč'];

/** Up to two wrong tiles: a part of the word with one letter changed to a look-alike. Never a right one. */
export function decoys(parts: string[], rnd: Rnd): string[] {
  const right = new Set(parts.map((p) => p.toLowerCase()));
  const all = parts.slice(1).flatMap((p) => [...p].flatMap((ch, i) => {
    const group = ALIKE.find((g) => g.includes(ch)) ?? '';
    return [...group].filter((x) => x !== ch).map((x) => p.slice(0, i) + x + p.slice(i + 1));
  }));
  return shuffle([...new Set(all)].filter((x) => !right.has(x)), rnd).slice(0, 2);
}

export function item(w: SpellWord, rnd: Rnd): Item {
  const parts = split(w.lt);
  return { ...w, parts, tiles: shuffle([...parts.slice(1), ...decoys(parts, rnd)], rnd) };
}

/** A round: own words that are due, then own words still being learned, then the most frequent words. */
export function spellRound(mine: MyWord[], top: SpellWord[], now: number, rnd: Rnd = Math.random): Item[] {
  const own = mine.filter((w) => canSpell(w.lemma)).map((w) => ({ w, lt: w.lemma, ru: w.ru, en: w.en }));
  const due = new Set(dueWords(own.map((x) => x.w), now));
  const known = new Set(own.map((x) => x.lt.toLowerCase()));
  const rest = top.filter((w) => canSpell(w.lt) && !known.has(w.lt.toLowerCase()));
  const plain = ({ lt, ru, en }: SpellWord) => ({ lt, ru, en });
  return [
    ...shuffle(own.filter((x) => due.has(x.w)), rnd),
    ...shuffle(own.filter((x) => !due.has(x.w)), rnd).sort((a, b) => a.w.box - b.w.box),
    // The most frequent ones first, but not always the same six.
    ...shuffle(rest.slice(0, 3 * ROUND), rnd),
  ].slice(0, ROUND).map((w) => item(plain(w), rnd));
}
