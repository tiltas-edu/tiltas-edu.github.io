import { expect, it } from 'vitest';
import { ratio, tokenPairs } from './contrast';
import css from '../styles/tokens.css?raw';

it('computes WCAG ratios', () => {
  expect(ratio('#000000', '#ffffff')).toBeCloseTo(21);
  expect(ratio('#ffffff', '#ffffff')).toBeCloseTo(1);
});

it('every text colour token passes WCAG AA on its background, light and dark', () => {
  const pairs = tokenPairs(css);
  expect(pairs.length).toBeGreaterThan(30);
  for (const p of pairs) {
    expect(p.fg && p.bg, p.name).toBeTruthy();
    expect(p.r, `${p.name}: ${p.fg} on ${p.bg}`).toBeGreaterThanOrEqual(4.5);
  }
});
