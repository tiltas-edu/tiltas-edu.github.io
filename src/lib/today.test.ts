import { describe, expect, it } from 'vitest';
import { nextTask, todayPlan, type TodayInput, type TodayTask } from './today';
import type { Log } from './progress';
import type { MyWord } from './mywords';

const NOW = new Date(2026, 11, 4, 15).getTime();
const tasks: TodayTask[] = [
  { id: 'a1', group: 'a', level: 2 }, { id: 'a2', group: 'a', level: 1 },
  { id: 'b1', group: 'b', level: 1 }, { id: 'b2', group: 'b', level: 1 },
];
const log = (o: Partial<Log>): Log => ({ state: 'solved', wrong: [], mistakes: 0, first: true, day: '', at: 1, ...o });
const word = (due: string, box = 1): MyWord => ({ lemma: `w${due}${box}`, ru: 'р', en: 'e', box, due, added: 1 });
const input = (o: Partial<TodayInput> = {}): TodayInput => ({ tasks, logs: {}, words: [], askedIds: [], askedDone: [], now: NOW, ...o });

describe('next task', () => {
  it('starts with the easiest task of the first group', () => {
    expect(nextTask(tasks, {})).toBe('a2');
  });
  it('finishes a group already started before opening a new one', () => {
    expect(nextTask(tasks, { b1: log({}) })).toBe('b2');
    expect(nextTask(tasks, { a2: log({}), b1: log({}) })).toBe('a1');
  });
  it('says null when every task was tried', () => {
    expect(nextTask(tasks, Object.fromEntries(tasks.map((t) => [t.id, log({})])))).toBeNull();
  });
});

describe('today plan', () => {
  it('for a new child: first words and the first task', () => {
    expect(todayPlan(input())).toEqual([{ kind: 'first-words' }, { kind: 'new', id: 'a2' }]);
  });
  it('words due today, not the ones due later', () => {
    const words = [word('2026-12-04'), word('2026-12-01'), word('2026-12-10')];
    expect(todayPlan(input({ words }))[0]).toEqual({ kind: 'words', n: 2 });
    expect(todayPlan(input({ words: [word('2026-12-10')] }))[0]).toEqual({ kind: 'new', id: 'a2' });
  });
  it('a task to solve again on another day comes before a wrong one, the oldest first', () => {
    const logs = {
      a1: log({ state: 'review', at: 1 }),
      a2: log({ state: 'recheck', day: '2026-12-03', at: 5 }),
      b1: log({ state: 'recheck', day: '2026-12-02', at: 3 }),
    };
    expect(todayPlan(input({ logs }))[1]).toEqual({ kind: 'fix', id: 'b1', again: true });
  });
  it('a task fixed today waits for tomorrow; a wrong one can be tried now', () => {
    const logs = { a1: log({ state: 'recheck', day: '2026-12-04' }), b1: log({ state: 'review' }) };
    expect(todayPlan(input({ logs }))[1]).toEqual({ kind: 'fix', id: 'b1', again: false });
  });
  it('a trainer round while some trainer tasks are not yet right, and never more than 3 steps', () => {
    const plan = todayPlan(input({ words: [word('2026-12-01')], logs: { a1: log({ state: 'review' }) }, askedIds: ['a1', 'b1'], askedDone: ['a1'] }));
    expect(plan.map((s) => s.kind)).toEqual(['words', 'fix', 'asked']);
    expect(plan[2]).toEqual({ kind: 'asked', left: 1 });
    expect(todayPlan(input({ askedIds: ['a1'], askedDone: ['a1'] })).some((s) => s.kind === 'asked')).toBe(false);
  });
  it('ignores logs of tasks that no longer exist', () => {
    expect(todayPlan(input({ logs: { gone: log({ state: 'review' }) } })).some((s) => s.kind === 'fix')).toBe(false);
  });
});
