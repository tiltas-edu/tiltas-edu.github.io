import { describe, expect, it } from 'vitest';
import { seeded } from './pairs';
import { ROUND, pieces, variant, wordRound, wordsOf, type WordPair } from './oneword';
import data from '../data/one-word-pairs.json';

const pairs: WordPair[] = data;
const nums = (s: string) => Number(s.replace(/\s/g, ''));

/** "6 + 4 + 6 + 4" from left to right; every sum in the data has signs of one kind only. */
function value(sum: string) {
  const [first, ...rest] = sum.split(/\s+(?=[+−·:]\s)/);
  return rest.reduce((v, part) => {
    const n = nums(part.slice(1));
    return part[0] === '+' ? v + n : part[0] === '−' ? v - n : part[0] === '·' ? v * n : v / n;
  }, nums(first));
}

describe('the pairs', () => {
  it('are enough for three different rounds, each id once', () => {
    expect(pairs.length).toBeGreaterThanOrEqual(3 * ROUND);
    expect(new Set(pairs.map((p) => p.id)).size).toBe(pairs.length);
  });
  it('differ in one single word', () => {
    for (const p of pairs) {
      const [a, b] = wordsOf(p.lt);
      expect(a, p.id).toMatch(/^\p{L}+$/u);
      expect(b, p.id).toMatch(/^\p{L}+$/u);
      expect(a).not.toBe(b);
      expect(p.lt.match(/\{/g), p.id).toHaveLength(1);
      expect(variant(p.lt, 0)).not.toMatch(/[{|}]/);
      // The word stands in its text once: only one tap can be right.
      for (const n of [0, 1] as const) {
        const w = wordsOf(p.lt)[n].toLowerCase();
        expect(pieces(p.lt, n).filter((x) => x.t.toLowerCase() === w), `${p.id}: ${w}`).toHaveLength(1);
      }
    }
  });
  it('have both languages, and three different meanings', () => {
    for (const p of pairs) for (const lang of ['ru', 'en'] as const) {
      expect(() => wordsOf(p.tr[lang]), p.id).not.toThrow();
      expect(p.gloss).toHaveLength(2);
      expect(p.gloss.every((g) => g[lang])).toBe(true);
      expect(new Set([...p.means, p.trap].map((m) => m[lang])).size, p.id).toBe(3);
      expect(p.means).toHaveLength(2);
    }
  });
  it('count right', () => {
    let seen = 0;
    for (const p of pairs) for (const m of [...p.means, p.trap]) for (const text of [m.ru, m.en]) {
      for (const [, sum, result] of text.matchAll(/(\d+(?: [+−·:] \d+)+) = (\d+)/g)) {
        expect(value(sum), `${p.id}: ${text}`).toBe(nums(result));
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(40);
  });
});

describe('a text cut into words', () => {
  it('puts back together to the same text', () => {
    for (const p of pairs) for (const n of [0, 1] as const) expect(pieces(p.lt, n).map((x) => x.t).join('')).toBe(variant(p.lt, n));
  });
});

describe('a round', () => {
  it('has five different pairs, none from the round before, and asks about both texts over time', () => {
    let before: string[] = [];
    const asked = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const r = wordRound(pairs, before, seeded(`w${i}`));
      const ids = r.map((x) => x.item.id);
      expect(new Set(ids).size).toBe(ROUND);
      expect(ids.some((id) => before.includes(id))).toBe(false);
      r.forEach((x) => asked.add(x.n));
      before = ids;
    }
    expect(asked.size).toBe(2);
  });
});
