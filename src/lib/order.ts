// "From small to big" game: sets of four cards to put in order, made by code, so the right order is certain.
// Pure, tested in order.test.ts.
import { LADDERS, find, type Kind } from './units';
import { compare } from './fraction';

export interface Card {
  /** "2 kg 480 g" or "3/4". */
  text: string;
  /** The same in the small unit ("2 480 g"); equal to `text` when it is already so. Empty for a fraction. */
  same: string;
  /** For the order: the number of small units, or the fraction as a number (only drawn, never compared). */
  value: number;
  frac?: [number, number];
}
export type Rule = 'units' | 'same-top' | 'same-bottom' | 'half';
export interface OrderSet {
  rule: Rule;
  /** "1 kg = 1 000 g" for units. */
  fact: string;
  /** As shown, mixed. */
  cards: Card[];
}

type Rnd = () => number;
const int = (rnd: Rnd, from: number, to: number) => from + Math.floor(rnd() * (to - from + 1));
const pick = <T>(rnd: Rnd, xs: readonly T[]) => xs[int(rnd, 0, xs.length - 1)];
function shuffle<T>(rnd: Rnd, xs: readonly T[]) {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(rnd, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 2480 -> "2 480", as in the tasks. The space does not break. */
export const num = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

/** Less than 0 when a is smaller. Fractions are compared in whole numbers, never as decimals. */
export const order = (a: Card, b: Card) => (a.frac && b.frac ? compare(...a.frac, ...b.frac) : a.value - b.value);
export const smallest = (cards: Card[]) => cards.reduce((a, b) => (order(b, a) < 0 ? b : a));

// Neighbours a child of grade 4 compares; `max` whole big units, `step` of the small ones.
export const SCALES: { kind: Kind; big: string; small: string; max: number; step: number }[] = [
  { kind: 'mass', big: 'kg', small: 'g', max: 5, step: 50 },
  { kind: 'mass', big: 't', small: 'kg', max: 5, step: 50 },
  { kind: 'length', big: 'km', small: 'm', max: 5, step: 50 },
  { kind: 'length', big: 'm', small: 'cm', max: 9, step: 5 },
  { kind: 'length', big: 'cm', small: 'mm', max: 9, step: 1 },
  { kind: 'capacity', big: 'l', small: 'ml', max: 5, step: 50 },
  { kind: 'time', big: 'h', small: 'min', max: 3, step: 5 },
  { kind: 'time', big: 'min', small: 's', max: 3, step: 5 },
];

/** Four quantities around the same whole number, written in different ways. */
export function unitSet(scale: (typeof SCALES)[number], rnd: Rnd): OrderSet {
  const L = LADDERS[scale.kind];
  const by = L[find(scale.kind, scale.big)].size / L[find(scale.kind, scale.small)].size;
  const n = int(rnd, 1, scale.max - 1);
  // Four different rests; the last cards also move one whole unit up.
  const rests = shuffle(rnd, Array.from({ length: by / scale.step - 1 }, (_, i) => (i + 1) * scale.step)).slice(0, 3);
  const small = (v: number) => `${num(v)}\u00a0${scale.small}`;
  const mixed = (w: number, r: number): Card => ({ text: `${w}\u00a0${scale.big} ${r}\u00a0${scale.small}`, same: small(w * by + r), value: w * by + r });
  const bare = (v: number): Card => ({ text: small(v), same: small(v), value: v });
  const whole = (w: number): Card => ({ text: `${w}\u00a0${scale.big}`, same: small(w * by), value: w * by });
  const cards = [mixed(n, rests[0]), bare(n * by + rests[1]), whole(pick(rnd, [n, n + 1])), pick(rnd, [mixed, (w: number, r: number) => bare(w * by + r)])(n, rests[2])];
  return { rule: 'units', fact: `1\u00a0${scale.big} = ${small(by)}`, cards: shuffle(rnd, cards) };
}

export const frac = (a: number, n: number): Card => ({ text: `${a}/${n}`, same: '', value: a / n, frac: [a, n] });

export function fractionSet(rule: Exclude<Rule, 'units'>, rnd: Rnd): OrderSet {
  let cards: Card[];
  if (rule === 'same-top') {
    // The same number of parts: 1/2, 1/3, 1/5, 1/8 or 2/3, 2/5, …
    const a = pick(rnd, [1, 1, 2, 3]);
    cards = shuffle(rnd, Array.from({ length: 10 - a }, (_, i) => a + 1 + i)).slice(0, 4).map((n) => frac(a, n));
  } else if (rule === 'same-bottom') {
    const n = int(rnd, 5, 10);
    cards = shuffle(rnd, Array.from({ length: n - 1 }, (_, i) => i + 1)).slice(0, 4).map((a) => frac(a, n));
  } else {
    // One half between a small and a big one; the fourth is on either side.
    const low = shuffle(rnd, [[1, 3], [1, 4], [1, 5], [2, 5], [1, 6], [3, 8], [1, 10]] as [number, number][]);
    const high = shuffle(rnd, [[2, 3], [3, 4], [4, 5], [3, 5], [5, 6], [7, 8], [9, 10]] as [number, number][]);
    cards = [[1, 2] as [number, number], low[0], high[0], rnd() < 0.5 ? low[1] : high[1]].map(([a, n]) => frac(a, n));
  }
  return { rule, fact: '', cards: shuffle(rnd, cards) };
}

export const SETS = 6;

/** A round: four sets of different units, then two of fractions. */
export function orderRound(rnd: Rnd = Math.random): OrderSet[] {
  const scales = shuffle(rnd, SCALES).slice(0, 4).map((s) => unitSet(s, rnd));
  const rules = shuffle(rnd, ['same-top', 'same-bottom', 'half'] as const).slice(0, 2).map((r) => fractionSet(r, rnd));
  return [...scales, ...rules];
}

