import { describe, expect, it } from 'vitest';
import { addDays, answer, dueWords, isKnown, newWord, stage, GAPS, KNOWN_BOX } from './mywords';

const at = (d: string) => new Date(`${d}T10:00:00`).getTime();
const e = { lemma: 'plotas', ru: 'площадь', en: 'area' };

describe('my words', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-11-29', 3)).toBe('2026-12-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('a new word is due today', () => {
    const w = newWord(e, at('2026-11-29'));
    expect(stage(w)).toBe('new');
    expect(dueWords([w], at('2026-11-29'))).toHaveLength(1);
  });
  it('each "know" moves the next review further away', () => {
    let w = newWord(e, at('2026-11-29'));
    const days: string[] = [];
    for (let i = 1; i < GAPS.length; i++) {
      w = answer(w, true, at(w.due));
      days.push(w.due);
    }
    expect(days).toEqual(['2026-11-30', '2026-12-03', '2026-12-10', '2026-12-31']);
    expect(isKnown(w)).toBe(true);
    // The last box stays the last one.
    expect(answer(w, true, at(w.due)).box).toBe(GAPS.length - 1);
  });
  it('"not yet" goes back to the start and comes back tomorrow', () => {
    let w = newWord(e, at('2026-11-29'));
    for (let i = 0; i < KNOWN_BOX; i++) w = answer(w, true, at(w.due));
    w = answer(w, false, at('2026-12-20'));
    expect(w).toMatchObject({ box: 0, due: '2026-12-21' });
    expect(stage(w)).toBe('new');
    expect(dueWords([w], at('2026-12-20'))).toHaveLength(0);
  });
  it('lists overdue words first', () => {
    const a = { ...newWord({ ...e, lemma: 'a' }, at('2026-11-01')), due: '2026-11-20' };
    const b = { ...newWord({ ...e, lemma: 'b' }, at('2026-10-01')), due: '2026-11-25' };
    expect(dueWords([b, a], at('2026-11-29')).map((x) => x.lemma)).toEqual(['a', 'b']);
  });
});
