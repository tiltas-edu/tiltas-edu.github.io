import { describe, expect, it } from 'vitest';
import { answerOf, hintForLinks, linkText, rightSide, wrongOnes, type Pair } from './pairs';

const pairs: Pair[] = [
  { lt: '6 · 7', to: '42' },
  { lt: '6 + 7', to: '13' },
  { lt: '42 : 6', to: '7' },
];

describe('pairs', () => {
  it('writes links and the answer', () => {
    expect(answerOf(pairs)).toBe('6 · 7 → 42; 6 + 7 → 13; 42 : 6 → 7');
    expect(linkText(pairs, { 0: '13' })).toBe('6 · 7 → 13; 6 + 7 → ?; 42 : 6 → ?');
  });
  it('finds wrong and missing links, ignoring case', () => {
    expect(wrongOnes(pairs, { 0: '42', 1: '13', 2: '7' })).toEqual([]);
    expect(wrongOnes(pairs, { 0: '13', 1: '42' })).toEqual([0, 1, 2]);
    expect(wrongOnes([{ lt: 'a', to: 'Kvadratas' }], { 0: 'kvadratas' })).toEqual([]);
  });
  it('gives the hint of a known wrong link only', () => {
    const m = [{ value: '6 + 7 → 42', hint: 'plus' }];
    expect(hintForLinks(m, pairs, { 1: '42' })).toBe('plus');
    expect(hintForLinks(m, pairs, { 0: '42' })).toBeNull();
  });
  it('mixes the right column the same way every time, never in the left order', () => {
    expect(rightSide(pairs, 'task-a')).toEqual(rightSide(pairs, 'task-a'));
    expect([...rightSide(pairs, 'task-a')].sort()).toEqual(['13', '42', '7']);
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) expect(rightSide(pairs, seed)).not.toEqual(['42', '13', '7']);
  });
  it('shows a shared option once', () => {
    expect(rightSide([{ lt: 'a', to: 'x' }, { lt: 'b', to: 'x' }, { lt: 'c', to: 'y' }], 's').length).toBe(2);
  });
});
