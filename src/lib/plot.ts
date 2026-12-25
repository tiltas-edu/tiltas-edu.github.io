// "Plot to order" game: build a rectangle with the asked perimeter, then the one with the biggest area.
// Pure, tested in plot.test.ts.
export interface Plot { length: number; width: number }

/** The squared field on the screen, in metres: every asked plot fits lying down. */
export const FIELD = { length: 12, width: 8 };
/** A new field starts with this one; its perimeter is never the asked one. */
export const START: Plot = { length: 3, width: 2 };

export const perimeter = (p: Plot) => 2 * (p.length + p.width);
export const area = (p: Plot) => p.length * p.width;

/** All plots with this perimeter, sides in whole metres, from the longest to the squarest (7 × 3 and 3 × 7 are one plot). */
export function plots(per: number): Plot[] {
  const half = per / 2;
  return Array.from({ length: Math.floor(half / 2) }, (_, i) => ({ length: half - 1 - i, width: i + 1 }));
}
export const biggest = (per: number) => Math.max(...plots(per).map(area));

export type Result = 'perimeter' | 'smaller' | 'biggest';
export const judge = (p: Plot, per: number): Result =>
  perimeter(p) !== per ? 'perimeter' : area(p) < biggest(per) ? 'smaller' : 'biggest';

// What the plot is, in the genitive: "Daržo perimetras – 20 m."
export const PLACES = [
  { lt: 'Sklypo', ru: 'участка', en: 'plot of land' },
  { lt: 'Daržo', ru: 'огорода', en: 'vegetable garden' },
  { lt: 'Kiemo', ru: 'двора', en: 'yard' },
] as const;
export interface PlotOrder { per: number; place: (typeof PLACES)[number] }

/** Three orders: a square is the biggest, then one where whole metres give no square, then a square again. */
export function plotRound(rnd: () => number = Math.random): PlotOrder[] {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];
  const skip = pick([16, 20, 24]);
  const [first, last] = [16, 20, 24].filter((p) => p !== skip);
  const from = Math.floor(rnd() * PLACES.length);
  return [first, pick([14, 18, 22]), last].map((per, i) => ({ per, place: PLACES[(from + i) % PLACES.length] }));
}
