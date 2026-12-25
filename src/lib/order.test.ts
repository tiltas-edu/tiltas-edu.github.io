import { describe, expect, it } from 'vitest';
import { seeded } from './pairs';
import { SCALES, SETS, fractionSet, num, order, orderRound, smallest, unitSet, type Card } from './order';
import { LADDERS, find } from './units';

const SEEDS = Array.from({ length: 300 }, (_, i) => `s${i}`);
const distinct = (cards: Card[]) => cards.every((a, i) => cards.every((b, j) => i === j || order(a, b) !== 0));

describe('sets of quantities', () => {
  it('are four different sizes, each worth what its text says', () => {
    for (const s of SCALES) {
      const size = (u: string) => LADDERS[s.kind][find(s.kind, u)].size;
      const value = (text: string) =>
        [...text.replace(/(\d)\u00a0(?=\d)/g, '$1').matchAll(/(\d+)\u00a0([a-z]+)/g)].reduce((sum, [, n, u]) => sum + Number(n) * size(u), 0) / size(s.small);
      for (const seed of SEEDS) {
        const { cards, fact } = unitSet(s, seeded(seed));
        expect(cards).toHaveLength(4);
        expect(distinct(cards), cards.map((c) => c.text).join(' | ')).toBe(true);
        for (const c of cards) {
          expect(value(c.text), c.text).toBe(c.value);
          expect(value(c.same), c.same).toBe(c.value);
        }
        const [one, many] = fact.split(' = ');
        expect(value(one)).toBe(value(many));
      }
    }
  });
});

describe('sets of fractions', () => {
  it('are four different sizes below one', () => {
    for (const rule of ['same-top', 'same-bottom', 'half'] as const) for (const seed of SEEDS) {
      const { cards } = fractionSet(rule, seeded(seed));
      expect(cards).toHaveLength(4);
      expect(distinct(cards), cards.map((c) => c.text).join(' ')).toBe(true);
      for (const c of cards) expect(c.frac![0]).toBeLessThan(c.frac![1]);
    }
  });
});

it('the smallest first gives the right order', () => {
  for (const seed of SEEDS) for (const set of orderRound(seeded(seed))) {
    const left = [...set.cards];
    const placed: Card[] = [];
    while (left.length) placed.push(...left.splice(left.indexOf(smallest(left)), 1));
    for (let i = 1; i < placed.length; i++) expect(order(placed[i - 1], placed[i])).toBeLessThan(0);
  }
});

it('a round has different units, then fractions', () => {
  const r = orderRound(seeded('x'));
  expect(r).toHaveLength(SETS);
  expect(new Set(r.slice(0, 4).map((s) => s.fact)).size).toBe(4);
  expect(r.slice(4).every((s) => s.rule !== 'units')).toBe(true);
  expect(num(2480)).toBe('2\u00a0480');
  expect(num(50)).toBe('50');
});
