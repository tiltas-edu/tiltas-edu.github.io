import { describe, expect, it } from 'vitest';
import { BADGES, bestWeek, daysThisWeek, earned, knownTop, masteredGroups, progressOf, weekOf, type Facts } from './achievements';
import type { Log } from './progress';
import type { MyWord } from './mywords';

const log = (l: Partial<Log>): Log => ({ state: 'solved', wrong: [], mistakes: 0, first: true, day: '', at: 0, ...l });
const word = (lemma: string, box: number): MyWord => ({ lemma, ru: '', en: '', box, due: '2026-11-29', added: 0 });
const none: Facts = { tasks: [], words: [], top: [], days: [], asked: [] };

describe('weeks', () => {
  it('starts a week on Monday', () => {
    expect(weekOf('2026-11-29')).toBe('2026-11-23'); // Sunday
    expect(weekOf('2026-11-30')).toBe('2026-11-30'); // Monday
  });
  it('counts distinct days of the best week and of this week', () => {
    const days = ['2026-11-23', '2026-11-25', '2026-11-29', '2026-11-30'];
    expect(bestWeek(days)).toBe(3);
    expect(bestWeek([])).toBe(0);
    expect(daysThisWeek(days, new Date('2026-12-01T12:00:00').getTime())).toBe(1);
  });
});

describe('badges', () => {
  it('nothing is earned on a fresh start', () => {
    expect(earned(none)).toEqual([]);
  });
  it('a first solved task and ten tasks read without the translation', () => {
    const tasks = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, group: 'g', log: log({ own: true }) }));
    const got = earned({ ...none, tasks });
    expect(got).toContain('first-task');
    expect(got).toContain('read-myself');
    expect(got).toContain('group-master');
  });
  it('a group is mastered only when every task in it is solved cleanly', () => {
    const f: Facts = { ...none, tasks: [
      { id: 'a', group: 'g1', log: log({}) }, { id: 'b', group: 'g1', log: log({ state: 'recheck' }) },
      { id: 'c', group: 'g2', log: log({}) }, { id: 'd', group: 'g3', log: null },
    ] };
    expect(masteredGroups(f)).toEqual(['g2']);
  });
  it('a mistake counts as fixed once the task is solved again without help', () => {
    const fixed = BADGES.find((b) => b.id === 'fixed')!;
    expect(fixed.have({ ...none, tasks: [{ id: 'a', group: 'g', log: log({ state: 'recheck', mistakes: 1 }) }] })).toBe(0);
    expect(fixed.have({ ...none, tasks: [{ id: 'a', group: 'g', log: log({ mistakes: 1 }) }] })).toBe(1);
  });
  it('known words count from box 3 and the top-100 meter uses the frequency order', () => {
    const words = [word('būti', 3), word('kiek', 4), word('metras', 1)];
    expect(knownTop({ ...none, words, top: ['ir', 'kiek', 'būti', 'metras'] })).toBe(2);
    const know10 = BADGES.find((b) => b.id === 'know-10')!;
    expect(progressOf(know10, { ...none, words })).toBe(2);
  });
  it('a medal once given is never lost', () => {
    const first = BADGES.find((b) => b.id === 'first-task')!;
    const f: Facts = { ...none, tasks: [{ id: 'a', group: 'g', log: log({ state: 'review' }) }] };
    expect(earned(f)).toEqual([]);
    expect(earned({ ...f, given: ['first-task', 'group-master'] })).toEqual(['first-task', 'group-master']);
    expect(progressOf(first, { ...f, given: ['first-task'] })).toBe(first.goal);
  });
  it('progress never goes past the goal', () => {
    const days = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26'];
    const b = BADGES.find((x) => x.id === 'three-days')!;
    expect(progressOf(b, { ...none, days })).toBe(3);
  });
  it('every badge has a Lithuanian name and a positive goal', () => {
    for (const b of BADGES) {
      expect(b.lt.length, b.id).toBeGreaterThan(0);
      expect(b.goal, b.id).toBeGreaterThan(0);
    }
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });
});

describe('understanding the question', () => {
  it('ten tasks of the trainer right at the first try', () => {
    expect(earned({ ...none, asked: Array.from({ length: 9 }, (_, i) => `t${i}`) })).not.toContain('asked');
    expect(earned({ ...none, asked: Array.from({ length: 10 }, (_, i) => `t${i}`) })).toContain('asked');
  });
});
