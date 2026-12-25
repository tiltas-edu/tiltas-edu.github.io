import { describe, expect, it } from 'vitest';
import { seeded } from './pairs';
import { FIELD, START, area, biggest, judge, perimeter, plotRound, plots, type Plot } from './plot';

const ASKED = [14, 16, 18, 20, 22, 24];
const all: Plot[] = Array.from({ length: FIELD.length * FIELD.width }, (_, i) => ({ length: (i % FIELD.length) + 1, width: Math.floor(i / FIELD.length) + 1 }));

describe('plots with one perimeter', () => {
  it('are all there, once each, and fit the field', () => {
    for (const per of ASKED) {
      const list = plots(per);
      for (const p of list) {
        expect(perimeter(p)).toBe(per);
        expect(p.length).toBeGreaterThanOrEqual(p.width);
        expect(p.length).toBeLessThanOrEqual(FIELD.length);
        expect(p.width).toBeLessThanOrEqual(FIELD.width);
      }
      const onField = all.filter((p) => perimeter(p) === per && p.length >= p.width);
      expect(list).toHaveLength(onField.length);
      expect(biggest(per)).toBe(Math.max(...all.filter((p) => perimeter(p) === per).map(area)));
    }
  });
  it('grow in area towards the square', () => {
    for (const per of ASKED) {
      const areas = plots(per).map(area);
      expect(areas).toEqual([...areas].sort((a, b) => a - b));
      expect(new Set(areas).size).toBe(areas.length);
    }
    expect(plots(20).map(area)).toEqual([9, 16, 21, 24, 25]);
  });
});

it('judges the perimeter first, then the area, whichever side is longer', () => {
  expect(judge({ length: 5, width: 4 }, 20)).toBe('perimeter');
  expect(judge({ length: 7, width: 3 }, 20)).toBe('smaller');
  expect(judge({ length: 3, width: 7 }, 20)).toBe('smaller');
  expect(judge({ length: 5, width: 5 }, 20)).toBe('biggest');
  expect(judge({ length: 4, width: 5 }, 18)).toBe('biggest');
});

it('a round has three different orders, the middle one without a square', () => {
  for (let i = 0; i < 300; i++) {
    const r = plotRound(seeded(`p${i}`));
    expect(r.map((o) => o.per % 4)).toEqual([0, 2, 0]);
    expect(new Set(r.map((o) => o.per)).size).toBe(3);
    expect(new Set(r.map((o) => o.place)).size).toBe(3);
    for (const o of r) {
      expect(ASKED).toContain(o.per);
      expect(judge(START, o.per)).toBe('perimeter');
    }
  }
});
