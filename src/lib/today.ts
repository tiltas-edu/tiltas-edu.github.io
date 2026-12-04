// "Today": a short plan of up to 3 steps on the home page, built from what this browser remembers, so a child
// opens the site and knows where to start. Pure, tested in today.test.ts. Order of steps:
//  1. words due for repetition (Leitner boxes), or the first words when there are none yet;
//  2. one old mistake: a task to solve again on another day (counts for the "fixed" medal), else a wrong one;
//  3. a "What is asked?" round while there are trainer tasks not yet right at the first try;
//  then the next new task, until there are 3 steps.
import { day, type Log } from './progress';
import { dueWords, type MyWord } from './mywords';

export interface TodayTask { id: string; group: string; level: number }

export type Step =
  | { kind: 'words'; n: number }
  | { kind: 'first-words' }
  | { kind: 'fix'; id: string; again: boolean }
  | { kind: 'asked'; left: number }
  | { kind: 'new'; id: string };

export interface TodayInput {
  /** Every task, in the order of the subject pages (group order, then level). */
  tasks: TodayTask[];
  logs: Record<string, Log | null>;
  words: MyWord[];
  /** Trainer task ids, and the ones already right at the first try. */
  askedIds: string[];
  askedDone: string[];
  now: number;
}

export const MAX_STEPS = 3;

/** The next untried task: in a group already started first (finish what was begun), else the first open group. */
export function nextTask(tasks: TodayTask[], logs: Record<string, Log | null>): string | null {
  const untried = tasks.filter((t) => !logs[t.id]);
  if (!untried.length) return null;
  const started = new Set(tasks.filter((t) => logs[t.id]).map((t) => t.group));
  const pick = (xs: TodayTask[]) => [...xs].sort((a, b) => a.level - b.level)[0]?.id ?? null;
  const inStarted = untried.filter((t) => started.has(t.group));
  if (inStarted.length) return pick(inStarted.filter((t) => t.group === inStarted[0].group));
  return pick(untried.filter((t) => t.group === untried[0].group));
}

export function todayPlan(i: TodayInput): Step[] {
  const steps: Step[] = [];
  const today = day(i.now);

  const due = dueWords(i.words, i.now).length;
  if (due) steps.push({ kind: 'words', n: due });
  else if (!i.words.length) steps.push({ kind: 'first-words' });

  // The oldest one first: a recheck from an earlier day (fixing it now is the point), then a wrong answer.
  const logs = Object.entries(i.logs).filter((e): e is [string, Log] => !!e[1] && i.tasks.some((t) => t.id === e[0]));
  const oldest = (xs: [string, Log][]) => [...xs].sort((a, b) => a[1].at - b[1].at)[0]?.[0];
  const again = oldest(logs.filter(([, l]) => l.state === 'recheck' && l.day < today));
  const wrong = oldest(logs.filter(([, l]) => l.state === 'review'));
  if (again) steps.push({ kind: 'fix', id: again, again: true });
  else if (wrong) steps.push({ kind: 'fix', id: wrong, again: false });

  const done = new Set(i.askedDone);
  const left = i.askedIds.filter((id) => !done.has(id)).length;
  if (left) steps.push({ kind: 'asked', left });

  if (steps.length < MAX_STEPS) {
    const next = nextTask(i.tasks, i.logs);
    if (next) steps.push({ kind: 'new', id: next });
  }
  return steps.slice(0, MAX_STEPS);
}
