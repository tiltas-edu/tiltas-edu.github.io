// A group of tasks as a bridge ("tiltas"): every solved task is a plank laid. Pure, tested in bridge.test.ts.
import { day, type Log } from './progress';
import { nextTask, type TodayTask } from './today';

export type Plank = 'laid' | 'again' | 'open';
type Logs = Record<string, Log | null | undefined>;

/** Solved, with help or without, lays the plank; a wrong answer leaves it to be tried again. */
export const plank = (log: Log | null | undefined): Plank => (!log ? 'open' : log.state === 'review' ? 'again' : 'laid');

/** The plank to step on next: the first one not laid, or -1 when the bridge is ready. */
export const nowAt = (ids: string[], logs: Logs) => ids.findIndex((id) => plank(logs[id]) !== 'laid');

/** Which planks to show when only `size` fit: one behind the current one, the rest ahead. */
export function stretch(total: number, at: number, size: number): [number, number] {
  const from = Math.max(0, Math.min((at < 0 ? total : at) - 1, total - size));
  return [from, Math.min(total, from + size)];
}

/** How far a plank is moved to the side, in percent of the room left: the bridge sways a little. */
export const sway = (i: number) => Math.round(50 + 50 * Math.sin(i * 0.9 + 0.5));

/**
 * The bridge of the home page: the one the child worked on today while it is not ready, so it does not change after
 * every task; else the one of the next new task; else the first with a plank to try again.
 */
export function homeBridge(tasks: TodayTask[], logs: Record<string, Log | null>, now: number): string | null {
  const ready = (group: string) => tasks.filter((t) => t.group === group).every((t) => plank(logs[t.id]) === 'laid');
  const today = tasks.filter((t) => logs[t.id] && day(logs[t.id]!.at) === day(now)).sort((a, b) => logs[b.id]!.at - logs[a.id]!.at);
  if (today[0] && !ready(today[0].group)) return today[0].group;
  const next = nextTask(tasks, logs);
  if (next) return tasks.find((t) => t.id === next)!.group;
  return tasks.find((t) => plank(logs[t.id]) !== 'laid')?.group ?? null;
}
