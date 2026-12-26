import { describe, expect, it } from 'vitest';
import type { Log } from './progress';
import { homeBridge, nowAt, plank, stretch, sway } from './bridge';

const NOW = new Date(2026, 11, 26, 12).getTime();
const DAY = 86400000;
const log = (state: Log['state'], at = NOW): Log => ({ state, wrong: [], mistakes: 0, first: false, day: '', at });
const task = (id: string, group: string, subject = 'math') => ({ id, group, subject, level: 1 });

describe('planks', () => {
  it('are laid by any right answer and stay open after a wrong one', () => {
    expect([null, log('review'), log('recheck'), log('solved')].map(plank)).toEqual(['open', 'again', 'laid', 'laid']);
  });
  it('the next one is the first not laid', () => {
    expect(nowAt(['a', 'b', 'c'], { a: log('solved'), c: log('solved') })).toBe(1);
    expect(nowAt(['a', 'b'], { a: log('review') })).toBe(0);
    expect(nowAt(['a'], { a: log('recheck') })).toBe(-1);
  });
  it('stay inside the room for the sway', () => {
    for (let i = 0; i < 40; i++) { expect(sway(i)).toBeGreaterThanOrEqual(0); expect(sway(i)).toBeLessThanOrEqual(100); }
  });
});

describe('the part of a long bridge on the home page', () => {
  it('always holds the current plank and never runs past the ends', () => {
    for (let total = 1; total <= 17; total++) for (let at = -1; at < total; at++) {
      const [a, b] = stretch(total, at, 4);
      expect(b - a).toBe(Math.min(4, total));
      expect(a).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(total);
      if (at >= 0) { expect(at).toBeGreaterThanOrEqual(a); expect(at).toBeLessThan(b); }
    }
  });
  it('shows one plank behind', () => expect(stretch(10, 5, 4)).toEqual([4, 8]));
});

describe('the bridge of the home page', () => {
  const tasks = [task('a1', 'a'), task('a2', 'a'), task('b1', 'b', 'lithuanian'), task('b2', 'b', 'lithuanian')];
  const logs = (l: Record<string, Log>) => ({ a1: null, a2: null, b1: null, b2: null, ...l });
  it('is the first one for a new visitor', () => expect(homeBridge(tasks, logs({}), NOW)).toBe('a'));
  it('stays the same during the day, and takes turns on another day', () => {
    expect(homeBridge(tasks, logs({ a1: log('solved') }), NOW)).toBe('a');
    expect(homeBridge(tasks, logs({ a1: log('solved', NOW - DAY) }), NOW)).toBe('b');
  });
  it('moves on when it is ready', () => expect(homeBridge(tasks, logs({ a1: log('solved'), a2: log('solved') }), NOW)).toBe('b'));
  it('comes back to a wrong answer when nothing new is left, and is gone when all is done', () => {
    const all = { a1: log('solved', 1), a2: log('review', 1), b1: log('solved', 1), b2: log('solved', 1) };
    expect(homeBridge(tasks, all, NOW)).toBe('a');
    expect(homeBridge(tasks, { ...all, a2: log('recheck', 1) }, NOW)).toBeNull();
  });
});
