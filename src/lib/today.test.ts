import { describe, expect, it } from 'vitest';
import { nextTask, planFor, stepDone, todayPlan, type TodayInput, type TodayTask } from './today';
import type { Log } from './progress';
import type { MyWord } from './mywords';

const NOW = new Date(2026, 11, 4, 15).getTime();
const tasks: TodayTask[] = [
  { id: 'a1', subject: 'x', group: 'a', level: 2 }, { id: 'a2', subject: 'x', group: 'a', level: 1 },
  { id: 'b1', subject: 'x', group: 'b', level: 1 }, { id: 'b2', subject: 'x', group: 'b', level: 1 },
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
  it('gives every subject its turn: a new one first, then the one practised longest ago', () => {
    const two = [...tasks, { id: 'c1', subject: 'y', group: 'c', level: 1 }, { id: 'c2', subject: 'y', group: 'c', level: 1 }];
    expect(nextTask(two, { a2: log({ at: 5 }) })).toBe('c1');
    expect(nextTask(two, { a2: log({ at: 5 }), c1: log({ at: 9 }) })).toBe('a1');
    expect(nextTask(two, { a2: log({ at: 5 }), c1: log({ at: 3 }) })).toBe('c2');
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

describe('the plan of one day', () => {
  const first = planFor(null, input({ askedIds: ['a1'] }));
  it('stays the same all day: a step done is ticked, not replaced', () => {
    expect(first.steps.map((s) => s.kind)).toEqual(['first-words', 'asked', 'new']);
    const i = input({ askedIds: ['a1'], logs: { a2: log({ at: NOW }) }, words: [word('2026-12-05')] });
    const later = planFor({ ...first, asked: true }, i);
    expect(later.steps).toEqual(first.steps);
    expect(later.steps.every((s) => stepDone(s, later, i))).toBe(true);
  });
  it('a wrong answer does not finish a step, words still due neither', () => {
    const i = input({ logs: { a2: log({ state: 'review', at: NOW }) }, words: [word('2026-12-04')] });
    expect(first.steps.map((s) => stepDone(s, first, i))).toEqual([false, false, false]);
  });
  it('an old mistake counts only when answered today', () => {
    const plan = { day: '2026-12-04', steps: [{ kind: 'fix' as const, id: 'a1', again: true }] };
    expect(stepDone(plan.steps[0], plan, input({ logs: { a1: log({ state: 'recheck', at: 1 }) } }))).toBe(false);
    expect(stepDone(plan.steps[0], plan, input({ logs: { a1: log({ at: NOW }) } }))).toBe(true);
  });
  it('is new on another day, and drops a task that is gone', () => {
    expect(planFor({ day: '2026-12-03', steps: [], asked: true }, input())).toEqual({ day: '2026-12-04', steps: todayPlan(input()) });
    expect(planFor({ day: '2026-12-04', steps: [{ kind: 'new', id: 'gone' }] }, input()).steps).toEqual([]);
  });
  it('a round finished before the plan was made is remembered', () => {
    const p = planFor({ day: '2026-12-04', steps: [], asked: true }, input({ askedIds: ['a1'] }));
    expect(p.steps.some((s) => s.kind === 'asked' && stepDone(s, p, input()))).toBe(true);
  });
});
