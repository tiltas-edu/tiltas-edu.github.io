// "What is asked?" trainer: the child reads a task and only picks what its question asks, then the unit of the
// answer. Pure helpers (tested in asked.test.ts) plus a small localStorage wrapper.
import { seeded } from './pairs';

export interface Choice {
  text: string;
  /** Null for the right one; a calm hint for a trap. */
  hint: string | null;
}

/** The right answer and the traps, mixed by the task id (the same order on every visit). */
export function whatChoices(what: string, traps: { text: string; hint: string }[], seed: string): Choice[] {
  return mix([{ text: what, hint: null }, ...traps], seed);
}

/** Unit options in a fixed, mixed order. */
export const unitChoices = (units: string[], seed: string) => mix(units, `${seed}:unit`);

function mix<T>(list: T[], seed: string) {
  const rnd = seeded(seed);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A round: up to `n` tasks, the ones not yet done right first, then the rest, each part shuffled by `rnd`.
 */
export function pickRound(ids: string[], done: string[], n: number, rnd = Math.random) {
  const shuffle = (xs: string[]) => {
    const out = [...xs];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const have = new Set(done);
  return [...shuffle(ids.filter((id) => !have.has(id))), ...shuffle(ids.filter((id) => have.has(id)))].slice(0, n);
}

// ---- Storage: task ids answered right at the first try (both steps). Every access is wrapped.

const KEY = 'tiltas:asked';

export function loadAsked(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as string[]; } catch { return []; }
}

export function markAsked(id: string) {
  try {
    const all = loadAsked();
    if (!all.includes(id)) localStorage.setItem(KEY, JSON.stringify([...all, id]));
  } catch { /* nothing to remember */ }
}

export function saveAsked(ids: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* nothing to remember */ }
}

export function clearAsked() {
  try { localStorage.removeItem(KEY); } catch { /* nothing remembered */ }
}
