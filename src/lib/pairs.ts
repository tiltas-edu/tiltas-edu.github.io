// "Sujunk" (match) tasks: every item on the left is linked to one option on the right.
// Pure helpers for TaskCheck, tested in pairs.test.ts.

export interface Pair { lt: string; to: string }
/** Left index -> chosen right option. */
export type Links = Record<number, string>;

const low = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
export const ARROW = ' → ';

/** "5 · 4 → 20; 6 + 7 → 13": how a set of links is shown and remembered. */
export const linkText = (pairs: Pair[], links: Links) =>
  pairs.map((p, i) => `${p.lt}${ARROW}${links[i] ?? '?'}`).join('; ');

/** The shown answer of a match task. */
export const answerOf = (pairs: Pair[]) => linkText(pairs, Object.fromEntries(pairs.map((p, i) => [i, p.to])));

/** Left indexes linked to a wrong option (or not linked). */
export const wrongOnes = (pairs: Pair[], links: Links) =>
  pairs.map((p, i) => (links[i] !== undefined && low(links[i]) === low(p.to) ? -1 : i)).filter((i) => i >= 0);

/** The hint of the first known wrong link: a mistake value is "left → right". */
export function hintForLinks(mistakes: { value: string; hint: string }[], pairs: Pair[], links: Links) {
  for (const m of mistakes) {
    const [l, r] = m.value.split('→').map(low);
    const i = pairs.findIndex((p) => low(p.lt) === l);
    if (i >= 0 && links[i] !== undefined && low(links[i]) === r) return m.hint;
  }
  return null;
}

// Small seeded generator, so the server and the browser show the same order (no hydration jump).
export function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** The right column: every option once, mixed by the task id, never in the left column's order. */
export function rightSide(pairs: Pair[], seed: string) {
  const opts = [...new Set(pairs.map((p) => p.to))];
  const rnd = seeded(seed);
  const out = [...opts];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((o, i) => o === opts[i])) out.push(out.shift()!);
  return out;
}
