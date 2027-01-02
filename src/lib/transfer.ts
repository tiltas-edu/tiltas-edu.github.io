// Moving progress to another device without an account or a server: everything this browser remembers is packed
// into a short code (compact JSON, deflate, base64url) that travels inside a link (#p=…, never sent to a server),
// a QR code of that link or a file. On the other device it is MERGED into what is already there, so nothing is lost
// and two devices can be used in turn. Pure helpers are tested in transfer.test.ts.
import { day, load, save, storedIds, type Log, type State } from './progress';
import { loadWords, saveWords, KNOWN_BOX, LAST_BOX, type MyWord } from './mywords';
import { loadDays, loadSeen, saveDays, saveSeen, type BadgeId } from './achievements';
import { loadAsked, saveAsked } from './asked';
import { loadListen, saveListen } from './listen';

export interface Bundle {
  log: Record<string, Log>;
  words: Record<string, MyWord>;
  days: string[];
  badges: string[];
  asked: string[];
  /** Pairs of the "By ear" game right at the first try. */
  listen: string[];
}

export const emptyBundle = (): Bundle => ({ log: {}, words: {}, days: [], badges: [], asked: [], listen: [] });

// ---- Merge

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort();

/** Both devices' progress together: the newer log of a task, the further card of a word, every day and medal. */
export function merge(here: Bundle, other: Bundle): Bundle {
  const log: Record<string, Log> = { ...here.log };
  for (const [id, b] of Object.entries(other.log)) {
    const a = log[id];
    if (!a) { log[id] = b; continue; }
    // The latest answer decides the state; mistakes and "read it myself" are kept from both.
    const out: Log = { ...(b.at > a.at ? b : a), mistakes: Math.max(a.mistakes, b.mistakes) };
    if (a.own || b.own) out.own = true;
    log[id] = out;
  }
  const words: Record<string, MyWord> = { ...here.words };
  for (const [k, b] of Object.entries(other.words)) {
    const a = words[k];
    if (!a) { words[k] = b; continue; }
    const win = b.box > a.box || (b.box === a.box && b.due > a.due) ? b : a;
    words[k] = { ...win, added: Math.min(a.added, b.added) };
  }
  return {
    log,
    words,
    days: union(here.days, other.days),
    badges: union(here.badges, other.badges),
    asked: union(here.asked, other.asked),
    listen: union(here.listen, other.listen),
  };
}

/** Largest QR version shown (125 modules, about 1 400 characters): a phone camera still reads it from a screen. */
export const QR_MAX_VERSION = 27;

export interface Summary { tasks: number; solved: number; words: number; known: number; asked: number; days: number }

export const summary = (b: Bundle): Summary => ({
  tasks: Object.keys(b.log).length,
  solved: Object.values(b.log).filter((l) => l.state === 'solved').length,
  words: Object.keys(b.words).length,
  known: Object.values(b.words).filter((w) => w.box >= KNOWN_BOX).length,
  asked: b.asked.length,
  days: b.days.length,
});

export const isEmpty = (b: Bundle) => Object.values(summary(b)).every((n) => n === 0) && b.listen.length === 0;

// ---- Compact form: short tuples instead of objects, days as numbers, answer times in minutes (only the order
// of two devices' answers matters), the day a word was added instead of its time. Form 2 writes them column by column
// (all the names, then all the states, …), which packs about a sixth shorter, and the tasks from the oldest answer on,
// each time as minutes since the one before. Form 1 had a tuple for every task and word; it can still be read.

const STATES: State[] = ['review', 'recheck', 'solved'];
const EPOCH = Date.UTC(2020, 0, 1);
const DAY = 86_400_000;
const MIN = 60_000;

/** "2026-12-03" -> days since 2020-01-01 (+1, so 0 stays "no day"). */
export function dayNum(d: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  return m ? Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - EPOCH) / DAY) + 1 : 0;
}

export function numDay(n: number) {
  if (!n) return '';
  const d = new Date(EPOCH + (n - 1) * DAY);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

type LogT = [number, number, number, number, number, ...string[]];
/** A word: lemma, box, due day, added day, and its translation only when the site dictionary has another one. */
type WordT = [string, number, number, number, string?, string?];
/** Lemma (lower case) -> [ru, en] of the words a tap can add, built with the page: translations need not travel. */
export type Dict = Record<string, [string, string]>;
/** The columns of a table: cells 0 … n-1, then the rest of each row (0 when there is none). */
type Cols = unknown[][];
type Packed = [2, Cols, Cols, number[], string[], string[], string[]];

const LOG_CELLS = 6;
const WORD_CELLS = 4;

const toCols = (rows: unknown[][], n: number): Cols =>
  [...Array.from({ length: n }, (_, k) => rows.map((r) => r[k])), rows.map((r) => (r.length > n ? r.slice(n) : 0))];

const toRows = (cols: unknown, n: number): unknown[][] =>
  !Array.isArray(cols) || cols.length !== n + 1 || !cols.every(Array.isArray) ? []
    : cols[0].map((_: unknown, i: number) => [...cols.slice(0, n).map((c) => c[i]), ...(Array.isArray(cols[n][i]) ? cols[n][i] : [])]);

export function pack(b: Bundle, dict: Dict = {}): Packed {
  let before = 0;
  const log = Object.entries(b.log)
    .map(([id, l]) => ({ id, l, at: Math.max(0, Math.round((l.at - EPOCH) / MIN)) }))
    .sort((x, y) => x.at - y.at)
    .map(({ id, l, at }): [string, ...LogT] => {
      const since = at - before;
      before = at;
      return [id, STATES.indexOf(l.state), l.mistakes, (l.first ? 1 : 0) | (l.own ? 2 : 0), dayNum(l.day), since, ...l.wrong];
    });
  const words = Object.values(b.words).map((w): WordT => {
    const d = dict[w.lemma.toLowerCase()];
    const same = d && d[0] === w.ru && d[1] === w.en;
    return same ? [w.lemma, w.box, dayNum(w.due), dayNum(day(w.added))] : [w.lemma, w.box, dayNum(w.due), dayNum(day(w.added)), w.ru, w.en];
  });
  return [2, toCols(log, LOG_CELLS), toCols(words, WORD_CELLS), b.days.map(dayNum), b.badges, b.asked, b.listen];
}

const isStr = (x: unknown): x is string => typeof x === 'string';
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const strs = (x: unknown) => (Array.isArray(x) ? x.filter(isStr) : []);

/** The bundle back from its compact form; null for anything that is not a Tiltas code. Bad entries are skipped. */
export function unpack(p: unknown, dict: Dict = {}): Bundle | null {
  if (!Array.isArray(p) || (p[0] !== 1 && p[0] !== 2) || typeof p[1] !== 'object' || p[1] === null || !Array.isArray(p[2])) return null;
  const columns = p[0] === 2;
  const logs: [unknown, unknown][] = columns ? toRows(p[1], LOG_CELLS).map(([id, ...t]) => [id, t]) : Object.entries(p[1]);
  const out = emptyBundle();
  let before = 0;
  for (const [id, t] of logs) {
    // A later time counts from this one, so it is added up even when the entry itself is skipped.
    if (columns && Array.isArray(t) && isNum(t[4])) t[4] = before += t[4];
    if (!isStr(id) || !Array.isArray(t) || !STATES[t[0]] || !t.slice(1, 5).every(isNum)) continue;
    const [s, mistakes, flags, d, at, ...wrong] = t as LogT;
    const l: Log = { state: STATES[s], wrong: wrong.filter(isStr).slice(0, 3), mistakes, first: !!(flags & 1), day: numDay(d), at: EPOCH + at * MIN };
    if (flags & 2) l.own = true;
    out.log[id] = l;
  }
  for (const t of columns ? toRows(p[2], WORD_CELLS) : (p[2] as unknown[])) {
    if (!Array.isArray(t) || !isStr(t[0]) || !t.slice(1, 4).every(isNum)) continue;
    const [lemma, box, due, added] = t as WordT;
    const [ru, en] = isStr(t[4]) && isStr(t[5]) ? [t[4], t[5]] : dict[lemma.toLowerCase()] ?? [];
    if (ru === undefined || en === undefined) continue;
    out.words[lemma.toLowerCase()] = { lemma, ru, en, box: Math.min(box, LAST_BOX), due: numDay(due), added: added ? EPOCH + (added - 1) * DAY : 0 };
  }
  out.days = (Array.isArray(p[3]) ? p[3] : []).filter(isNum).map(numDay).filter(Boolean).sort();
  out.badges = strs(p[4]);
  out.asked = strs(p[5]);
  // Codes made before the game have no such part.
  out.listen = strs(p[6]);
  return out;
}

// ---- Code: deflate + base64url (CompressionStream exists in every current browser and in Node).

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const res = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

const toB64 = (bytes: Uint8Array) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function encode(b: Bundle, dict: Dict = {}) {
  return toB64(await pipe(new TextEncoder().encode(JSON.stringify(pack(b, dict))), new CompressionStream('deflate-raw')));
}

/** A bundle from a code, a whole link with #p=… or a file holding either; null when it is not one. */
export async function decode(text: string, dict: Dict = {}): Promise<Bundle | null> {
  const code = (/[#&]p=([\w-]+)/.exec(text)?.[1] ?? text).trim();
  if (!/^[\w-]+$/.test(code)) return null;
  try {
    const raw = await pipe(fromB64(code), new DecompressionStream('deflate-raw'));
    return unpack(JSON.parse(new TextDecoder().decode(raw)), dict);
  } catch { return null; }
}

// ---- This browser

export function readLocal(): Bundle {
  const log: Record<string, Log> = {};
  for (const id of storedIds()) {
    const l = load(id);
    if (l) log[id] = l;
  }
  return { log, words: loadWords(), days: loadDays(), badges: loadSeen() ?? [], asked: loadAsked(), listen: loadListen() };
}

/** Merges the bundle into this browser and tells the open islands (medals, words) to refresh. */
export function applyLocal(other: Bundle) {
  const here = readLocal();
  const all = merge(here, other);
  for (const [id, l] of Object.entries(all.log)) save(id, l);
  saveWords(all.words);
  saveDays(all.days);
  // Medals seen on the other device are not announced again; the rail adds new ones itself.
  if (all.badges.length || loadSeen() !== null) saveSeen(all.badges as BadgeId[]);
  saveAsked(all.asked);
  saveListen(all.listen);
  try { window.dispatchEvent(new Event('tiltas:asked')); } catch { /* no window in tests */ }
  return all;
}
