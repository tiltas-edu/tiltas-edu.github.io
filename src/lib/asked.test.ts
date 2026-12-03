import { describe, expect, it } from 'vitest';
import { pickRound, unitChoices, whatChoices } from './asked';

interface Tri { ru: string; en: string }
interface Asked { what: Tri; traps: (Tri & { hint: Tri })[]; unit?: string; units?: string[]; unitHint?: Tri }
type Task = { answer: string; lt: string; asked?: Asked };
const files = import.meta.glob<Task>('../content/tasks/*.json', { eager: true, import: 'default' });
const tasks = Object.entries(files)
  .map(([path, t]) => ({ ...t, id: path.split('/').pop()!.replace('.json', '') }))
  .filter((t): t is Task & { id: string; asked: Asked } => !!t.asked);

describe('trainer data', () => {
  it('has enough tasks for a round', () => {
    expect(tasks.length).toBeGreaterThanOrEqual(10);
  });
  it.each(tasks)('$id: the right answer is not also a trap, every trap has a hint', (t) => {
    for (const lang of ['ru', 'en'] as const) {
      const texts = [t.asked.what[lang], ...t.asked.traps.map((x) => x[lang])];
      expect(new Set(texts).size, lang).toBe(texts.length);
      for (const x of t.asked.traps) expect(x.hint[lang].length, lang).toBeGreaterThan(0);
    }
  });
  it.each(tasks.filter((t) => t.asked.unit))('$id: the unit is an option and the unit of the answer', (t) => {
    const { unit, units = [] } = t.asked;
    expect(units).toContain(unit);
    expect(units.length).toBeGreaterThanOrEqual(2);
    expect(new Set(units).size).toBe(units.length);
    // "3 900 g", "135 min (2 h 15 min)", "y = 52 ct": the first unit written after the number.
    expect(t.answer.replace(/^\p{L}\s*=\s*/u, '').replace(/^[\d\s]+/, '').split(/[\s(]/)[0]).toBe(unit);
  });
  it('the question is in the text', () => {
    for (const t of tasks) expect(t.lt, t.id).toMatch(/\?|apskaičiuok|sužinok/i);
  });
});

describe('choices', () => {
  const traps = [{ text: 'b', hint: 'hb' }, { text: 'c', hint: 'hc' }];
  it('keeps every option once, the same order for the same task', () => {
    const a = whatChoices('a', traps, 'task-1');
    expect(a.map((x) => x.text).sort()).toEqual(['a', 'b', 'c']);
    expect(whatChoices('a', traps, 'task-1')).toEqual(a);
    expect(a.find((x) => x.text === 'a')!.hint).toBeNull();
    expect(unitChoices(['m', 'm²'], 'x').sort()).toEqual(['m', 'm²']);
  });
  it('a round brings tasks not done yet first', () => {
    const r = pickRound(['a', 'b', 'c', 'd'], ['a', 'b'], 3, () => 0.5);
    expect(r).toHaveLength(3);
    expect(r.slice(0, 2).sort()).toEqual(['c', 'd']);
    expect(pickRound(['a'], [], 10)).toEqual(['a']);
  });
});
