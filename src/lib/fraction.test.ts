import { describe, expect, it } from 'vitest';
import { addFractions, compare, equal, gcd, lcm, meaning, name, partOf, simplifySteps, simplifyText } from './fraction';

describe('fraction strips', () => {
  it('names fractions in every language', () => {
    expect(name('lt', 3, 4)).toBe('trys ketvirtosios');
    expect(name('ru', 3, 4)).toBe('три четвёртых');
    expect(name('en', 3, 4)).toBe('three quarters');
    expect(name('lt', 1, 2)).toBe('viena antroji (pusė)');
    expect(name('ru', 1, 3)).toBe('одна третья');
    expect(name('lt', 10, 10)).toBe('dešimt dešimtųjų = 1');
    expect(name('lt', 5, 8)).toBe('penkios aštuntosios');
  });
  it('finds equal fractions on the wall', () => {
    expect(equal(1, 2)).toEqual([[2, 4], [3, 6], [4, 8], [5, 10]]);
    expect(equal(1, 3)).toEqual([[2, 6], [3, 9]]);
    expect(equal(1, 7)).toEqual([]);
    expect(compare(1, 3, 1, 4)).toBe(1);
    expect(compare(2, 4, 1, 2)).toBe(0);
  });
  it('explains a part of a number', () => {
    expect(partOf(12, 3, 4).lt).toBe('3/4 skaičiaus 12: 12 : 4 = 3 – tai viena dalis. 3 · 3 = 9.');
    expect(partOf(12, 1, 4).ru).toBe('1/4 от 12: 12 : 4 = 3 — это одна часть.');
    expect(partOf(13, 1, 4).ru).toContain('12, 16');
  });
  it('agrees the number with the noun', () => {
    expect(meaning(3, 4).lt).toBe('Juosta padalyta į 4 lygias dalis, imame 3.');
    expect(meaning(3, 10).lt).toContain('10 lygių dalių');
    expect(meaning(3, 5).ru).toContain('5 равных частей');
    expect(meaning(1, 2).ru).toContain('2 равные части');
  });
});

describe('simplifying and adding', () => {
  it('simplifies step by step', () => {
    expect(simplifySteps(12, 18)).toEqual([{ by: 2, a: 6, n: 9 }, { by: 3, a: 2, n: 3 }]);
    expect(simplifySteps(8, 8)).toEqual([{ by: 2, a: 4, n: 4 }, { by: 2, a: 2, n: 2 }, { by: 2, a: 1, n: 1 }]);
    expect(simplifySteps(5, 7)).toEqual([]);
    expect(simplifyText(6, 8).lt).toBe('Didžiausias bendrasis daliklis – 2. 6 : 2 = 3, 8 : 2 = 4. Taigi 6/8 = 3/4.');
    expect(simplifyText(4, 4).ru).toContain('4/4 = 1.');
    expect(simplifyText(3, 7).ru).toContain('не сокращается');
  });
  it('adds with the same denominator', () => {
    const s = addFractions(1, 5, 2, 5);
    expect([s.d, s.s, s.p, s.q]).toEqual([5, 3, 3, 5]);
    expect(s.lines).toHaveLength(1);
  });
  it('adds with a common denominator, simplifies and finds the whole part', () => {
    const s = addFractions(1, 2, 1, 4);
    expect([s.d, s.x, s.y, s.p, s.q]).toEqual([4, 2, 1, 3, 4]);
    expect(s.lines[1].ru).toBe('Числитель и знаменатель умножаем на одно и то же число: 1/2 → · 2 → 2/4; 1/4.');
    const t = addFractions(5, 6, 3, 4);
    expect([t.d, t.s, t.p, t.q]).toEqual([12, 19, 19, 12]);
    expect(t.lines.at(-1)!.lt).toContain('19/12 = 1 7/12');
    const u = addFractions(3, 4, 1, 4);
    expect([u.p, u.q]).toEqual([1, 1]);
    expect(u.lines.at(-1)!.ru).toContain('4/4 = 1.');
    expect(lcm(6, 4)).toBe(12);
    expect(gcd(12, 18)).toBe(6);
  });
});
