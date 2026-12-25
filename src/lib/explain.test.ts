import { describe, expect, it } from 'vitest';
import { seeded } from './pairs';
import { TASKS, explainRound, quotesTask } from './explain';

interface Task { group: string; level: number; lt: string; asked?: { traps: { hint: { ru: string } }[] } }
const files = import.meta.glob<Task>('../content/tasks/*.json', { eager: true, import: 'default' });
const items = Object.entries(files)
  .filter(([, d]) => d.asked?.traps.some((t) => quotesTask(t.hint.ru)))
  .map(([f, d]) => ({ id: f.split('/').pop()!.replace('.json', ''), group: d.group, level: d.level }));

it('knows a hint that quotes the task', () => {
  expect(quotesTask('Ширина — шаг. «plotas» — площадь.')).toBe(true);
  expect(quotesTask('Периметр уже дан: 60 m.')).toBe(false);
  expect(quotesTask('Слова «всего» нет.')).toBe(false);
});

it('there are enough tasks with a word to show', () => {
  expect(items.length).toBeGreaterThanOrEqual(40);
  expect(new Set(items.map((x) => x.group)).size).toBeGreaterThanOrEqual(8);
});

describe('a round', () => {
  it('has three tasks of different kinds, the easiest first, none from the round before', () => {
    let before: string[] = [];
    for (let i = 0; i < 300; i++) {
      const r = explainRound(items, before, seeded(`e${i}`));
      expect(r).toHaveLength(TASKS);
      expect(new Set(r.map((x) => x.group)).size).toBe(TASKS);
      expect(r.map((x) => x.level)).toEqual(r.map((x) => x.level).sort());
      expect(r.some((x) => before.includes(x.id))).toBe(false);
      before = r.map((x) => x.id);
    }
  });
  it('is shorter when there are fewer kinds', () => {
    expect(explainRound([{ id: 'a', group: 'g', level: 1 }, { id: 'b', group: 'g', level: 1 }], [], seeded('x'))).toHaveLength(1);
    expect(explainRound([])).toEqual([]);
  });
});
