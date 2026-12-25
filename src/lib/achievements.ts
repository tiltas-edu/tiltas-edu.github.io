// Achievements: badges for learning habits (reading by yourself, fixing mistakes, learning words, coming back),
// never for speed and never lost. Pure rules (tested in achievements.test.ts) plus small localStorage wrappers.
import { day, type Log } from './progress';
import { addDays, isKnown, type MyWord } from './mywords';
import { clearAsked } from './asked';

export interface Facts {
  /** Every task of the site with its group, and this browser's log for it (null: never answered). */
  tasks: { id: string; group: string; log: Log | null }[];
  words: MyWord[];
  /** Lemmas of the most frequent words, most frequent first. */
  top: string[];
  /** Local days (YYYY-MM-DD) with any practice. */
  days: string[];
  /** Tasks of the "What is asked?" trainer answered right at the first try. */
  asked: string[];
  /** Medals already given: they stay whatever happens later (a new mistake, a forgotten word, a new task in a group). */
  given?: BadgeId[];
}

export type BadgeId = 'first-task' | 'read-myself' | 'fixed' | 'group-master' | 'first-words' | 'asked' | 'know-10' | 'know-50' | 'three-days';
export interface Badge {
  id: BadgeId;
  /** Lithuanian name, shown in every language (the translation goes under it). */
  lt: string;
  icon: 'check' | 'book' | 'lithuanian' | 'bulb' | 'flag' | 'star' | 'medal';
  /** Colour token suffix: var(--c-<color>). */
  color: 'math' | 'nature' | 'lithuanian' | 'society' | 'physics' | 'lang-en';
  goal: number;
  have: (f: Facts) => number;
}

const solved = (f: Facts) => f.tasks.filter((t) => t.log?.state === 'solved' || t.log?.state === 'recheck');
/** Mondays-based week key: the Monday's local day. */
export const weekOf = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number);
  const wd = (new Date(y, m - 1, dd).getDay() + 6) % 7; // Monday 0 … Sunday 6
  return addDays(d, -wd);
};
/** The most practice days in any one week. */
export const bestWeek = (days: string[]) => {
  const by = new Map<string, Set<string>>();
  for (const d of days) {
    const w = weekOf(d);
    if (!by.has(w)) by.set(w, new Set());
    by.get(w)!.add(d);
  }
  return Math.max(0, ...[...by.values()].map((s) => s.size));
};
export const daysThisWeek = (days: string[], now: number) => {
  const w = weekOf(day(now));
  return new Set(days.filter((d) => weekOf(d) === w)).size;
};
/** Groups whose every task is solved. */
export const masteredGroups = (f: Facts) => {
  const by = new Map<string, boolean>();
  for (const t of f.tasks) by.set(t.group, (by.get(t.group) ?? true) && t.log?.state === 'solved');
  return [...by].filter(([, ok]) => ok).map(([g]) => g);
};
/** How many of the most frequent words are known in "My words". */
export const knownTop = (f: Facts, n = 100) => {
  const known = new Set(f.words.filter(isKnown).map((w) => w.lemma.toLowerCase()));
  return f.top.slice(0, n).filter((l) => known.has(l.toLowerCase())).length;
};

export const WEEK_GOAL = 3;

// Order is the order on the page: the first ones come quickly, the later ones take weeks.
export const BADGES: Badge[] = [
  { id: 'first-task', lt: 'Pirmas uždavinys', color: 'math', icon: 'check', goal: 1, have: (f) => solved(f).length },
  { id: 'first-words', lt: 'Pirmieji žodžiai', color: 'lithuanian', icon: 'book', goal: 10, have: (f) => f.words.length },
  { id: 'read-myself', lt: 'Skaitau savarankiškai', color: 'society', icon: 'lithuanian', goal: 10, have: (f) => f.tasks.filter((t) => t.log?.own).length },
  { id: 'asked', lt: 'Suprantu klausimą', color: 'math', icon: 'bulb', goal: 10, have: (f) => f.asked.length },
  // A task answered wrong once and later solved on another day without help.
  { id: 'fixed', lt: 'Ištaisiau klaidą', color: 'nature', icon: 'bulb', goal: 1, have: (f) => f.tasks.filter((t) => t.log?.state === 'solved' && t.log.mistakes > 0).length },
  { id: 'three-days', lt: 'Trys dienos', color: 'physics', icon: 'flag', goal: WEEK_GOAL, have: (f) => bestWeek(f.days) },
  { id: 'know-10', lt: 'Žinau 10 žodžių', color: 'lang-en', icon: 'star', goal: 10, have: (f) => f.words.filter(isKnown).length },
  { id: 'group-master', lt: 'Tema įveikta', color: 'nature', icon: 'medal', goal: 1, have: (f) => masteredGroups(f).length },
  { id: 'know-50', lt: 'Žinau 50 žodžių', color: 'lithuanian', icon: 'star', goal: 50, have: (f) => f.words.filter(isKnown).length },
];

/** How far a medal is; a medal once given stays full. */
export const progressOf = (b: Badge, f: Facts) => (f.given?.includes(b.id) ? b.goal : Math.min(b.have(f), b.goal));
export const earned = (f: Facts) => BADGES.filter((b) => progressOf(b, f) >= b.goal).map((b) => b.id);

// ---- Storage. Every access is wrapped: private mode or blocked storage simply remembers nothing.

const DAYS = 'tiltas:days';
const SEEN = 'tiltas:badges';

export function loadDays(): string[] {
  try { return JSON.parse(localStorage.getItem(DAYS) || '[]') as string[]; } catch { return []; }
}

/** Marks today as a practice day (kept for 8 weeks). */
export function markDay(now = Date.now()) {
  try {
    const today = day(now);
    const days = loadDays();
    if (days.includes(today)) return;
    const from = addDays(today, -56);
    localStorage.setItem(DAYS, JSON.stringify([...days.filter((d) => d >= from), today]));
  } catch { /* nothing to remember */ }
}

export function saveDays(days: string[]) {
  try { localStorage.setItem(DAYS, JSON.stringify(days)); } catch { /* nothing to remember */ }
}

/** Medals already given (and announced), kept forever; null before the first visit with achievements. */
export function loadSeen(): BadgeId[] | null {
  try {
    const raw = localStorage.getItem(SEEN);
    return raw ? (JSON.parse(raw) as BadgeId[]) : null;
  } catch { return null; }
}

export function saveSeen(ids: BadgeId[]) {
  try { localStorage.setItem(SEEN, JSON.stringify(ids)); } catch { /* nothing to remember */ }
}

export function clearAchievements() {
  try { localStorage.removeItem(DAYS); localStorage.removeItem(SEEN); } catch { /* nothing remembered */ }
  clearAsked();
}
