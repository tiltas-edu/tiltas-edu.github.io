// Client side: loads /catalog.json once per page and builds the achievement facts from this browser's storage.
import { load } from './progress';
import { loadWords } from './mywords';
import { loadDays, loadSeen, type Facts } from './achievements';
import { loadAsked } from './asked';

export interface Catalog { tasks: [string, string][]; top: { lemma: string; ru: string; en: string }[] }

let cached: Promise<Catalog | null> | null = null;
export function loadCatalog(base: string) {
  cached ??= fetch(`${base}/catalog.json`).then((r) => (r.ok ? (r.json() as Promise<Catalog>) : null)).catch(() => null);
  return cached;
}

export const factsFrom = (c: Catalog): Facts => ({
  tasks: c.tasks.map(([id, group]) => ({ id, group, log: load(id) })),
  words: Object.values(loadWords()),
  top: c.top.map((w) => w.lemma),
  days: loadDays(),
  asked: loadAsked(),
  given: loadSeen() ?? [],
});
