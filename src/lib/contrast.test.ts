import { expect, it } from 'vitest';
import { ratio, tokenPairs } from './contrast';
import { DEFAULT_PALETTE, PALETTES } from './palettes';
import css from '../styles/tokens.css?raw';
import extra from '../styles/palettes.css?raw';

it('computes WCAG ratios', () => {
  expect(ratio('#000000', '#ffffff')).toBeCloseTo(21);
  expect(ratio('#ffffff', '#ffffff')).toBeCloseTo(1);
});

it.each(PALETTES)('every text colour token of the %s palette passes WCAG AA, light and dark', (p) => {
  const pairs = tokenPairs(css, extra, p === DEFAULT_PALETTE ? undefined : p);
  expect(pairs.length).toBeGreaterThan(30);
  for (const x of pairs) {
    expect(x.fg && x.bg, x.name).toBeTruthy();
    expect(x.r, `${x.name}: ${x.fg} on ${x.bg}`).toBeGreaterThanOrEqual(4.5);
  }
});

it('every extra palette is really in palettes.css, light and dark', () => {
  for (const p of PALETTES.filter((x) => x !== DEFAULT_PALETTE)) {
    expect(extra.split(`:root[data-palette='${p}'] {`).length - 1, p).toBe(2);
    expect(extra, p).toContain(`--swatch-${p}:`);
  }
});
