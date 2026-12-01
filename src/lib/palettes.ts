// Colour palettes: pastel is the default (tokens.css), the others override it from palettes.css.
export const PALETTES = ['pastel', 'juicy', 'neon'] as const;
export type Palette = (typeof PALETTES)[number];
export const DEFAULT_PALETTE: Palette = 'pastel';
/** localStorage key; read before first paint in the layout. */
export const PALETTE_KEY = 'tiltas-palette';
