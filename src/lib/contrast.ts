// WCAG contrast of the colour tokens, read from tokens.css itself (used by /design/ and contrast.test.ts).

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** `--c-*` hex values of the block that starts at `from` (up to its first closing brace). */
const block = (css: string, from: string): Record<string, string> => {
  const i = css.indexOf(from);
  if (i < 0) return {};
  return Object.fromEntries([...css.slice(i, css.indexOf('}', i)).matchAll(/--c-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
};

// Text (or icon) colour on background colour, by token name.
const ROWS: [string, string, string][] = [
  ['Text', 'ink', 'bg'], ['Text on card', 'ink', 'surface'], ['Muted text', 'muted', 'bg'], ['Muted text on card', 'muted', 'surface'],
  ['Text on tinted block', 'ink', 'surface-2'], ['Link', 'brand', 'bg'], ['Brand button', 'on-brand', 'brand'],
  ['Accent / highlight', 'on-accent', 'accent'], ['Hint block', 'ink', 'hint-bg'], ['Success block', 'ink', 'success-bg'], ['Error block', 'ink', 'error-bg'],
  ['Maths', 'on-subject', 'math'], ['Physics', 'on-subject', 'physics'], ['Science', 'on-subject', 'nature'],
  ['World studies', 'on-subject', 'society'], ['Lithuanian', 'on-subject', 'lithuanian'],
  ['LT chip', 'on-subject', 'lang-lt'], ['RU chip', 'on-subject', 'lang-ru'], ['EN chip', 'on-subject', 'lang-en'],
  ['Success', 'success', 'surface'], ['Error', 'error', 'surface'],
];

/** Every text/background pair in the light and the dark theme, with its contrast ratio. */
export function tokenPairs(css: string) {
  const light = block(css, ':root {');
  const dark = { ...light, ...block(css, '@media (prefers-color-scheme: dark)') };
  return (['light', 'dark'] as const).flatMap((mode) => {
    const c = mode === 'light' ? light : dark;
    return ROWS.map(([name, f, b]) => ({ name: `${name} (${mode})`, token: `--c-${f} on --c-${b}`, fg: c[f], bg: c[b], r: ratio(c[f], c[b]) }));
  });
}
