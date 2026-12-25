// "Explain it to me" game for a child and an adult: which tasks to take, and which mistake the adult makes on purpose.
// Pure, tested in explain.test.ts.
export interface Explainable { id: string; group: string; level: number }

/** A hint that quotes the task ("«plotą» — площадь"): the child can show the word that proves the adult wrong. */
export const quotesTask = (hintRu: string) => /«[^»]*[a-ząčęėįšųūž]{2}[^»]*»/i.test(hintRu);

export const TASKS = 3;

/** Three tasks of different kinds, the easiest first; those of the round before (`skip`) are left out. */
export function explainRound<T extends Explainable>(items: T[], skip: string[] = [], rnd: () => number = Math.random): T[] {
  const left = items.filter((x) => !skip.includes(x.id));
  const out: T[] = [];
  while (out.length < TASKS) {
    const free = left.filter((x) => !out.some((o) => o.group === x.group));
    if (!free.length) break;
    // First the kind, then the task: a kind with many tasks does not come more often.
    const groups = [...new Set(free.map((x) => x.group))];
    const group = groups[Math.floor(rnd() * groups.length)];
    const same = free.filter((x) => x.group === group);
    out.push(same[Math.floor(rnd() * same.length)]);
  }
  return out.sort((a, b) => a.level - b.level);
}
