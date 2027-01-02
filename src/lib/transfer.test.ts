import { describe, expect, it } from 'vitest';
import { encode as qr } from 'uqr';
import { QR_MAX_VERSION, dayNum, decode, emptyBundle, encode, isEmpty, merge, numDay, pack, summary, unpack, type Bundle, type Dict } from './transfer';
import type { Log } from './progress';
import type { MyWord } from './mywords';

const files = import.meta.glob<unknown>('../content/tasks/*.json', { eager: true, import: 'default' });
const taskIds = Object.keys(files).map((p) => p.split('/').pop()!.replace('.json', ''));

const log = (o: Partial<Log> = {}): Log => ({ state: 'solved', wrong: [], mistakes: 0, first: true, day: '', at: 1_700_000_040_000, ...o });
const word = (lemma: string, o: Partial<MyWord> = {}): MyWord => ({ lemma, ru: `ru ${lemma}`, en: `en ${lemma}`, box: 1, due: '2026-12-04', added: Date.UTC(2026, 0, 1), ...o });

/** The site dictionary knows most words, with these translations. */
const dict: Dict = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [`žodis${i}ių`, [`перевод слова ${i}`, `word translation ${i}`]]));

/** A child who used the site a lot: every task tried, 150 words, 8 weeks of practice. */
function heavy(): Bundle {
  const b = emptyBundle();
  // Uneven pauses between the answers, as in life: an even step would pack unfairly well.
  let at = 1_789_999_980_000;
  taskIds.forEach((id, i) => {
    at += (1 + ((i * i * 7919) % 2900)) * 60_000;
    b.log[id] = i % 3
      ? log({ at })
      : log({ state: 'recheck', wrong: ['128', '3 m²', 'perimetras'], mistakes: 4, first: false, day: '2026-11-20', own: true, at });
  });
  for (let i = 0; i < 150; i++) {
    const lemma = `žodis${i}ių`;
    b.words[lemma] = word(lemma, { ru: `перевод слова ${i}`, en: `word translation ${i}`, box: i % 5, added: Date.UTC(2026, 9, 1 + i) });
  }
  for (let i = 0; i < 56; i++) b.days.push(numDay(dayNum('2026-10-01') + i));
  b.badges = ['first', 'words', 'own', 'week', 'asked'];
  b.asked = taskIds.slice(0, 40);
  b.listen = ['plotas-plotis', 'kiek-tiek'];
  return b;
}

describe('days as numbers', () => {
  it('goes there and back', () => {
    for (const d of ['2020-01-01', '2026-02-28', '2028-02-29', '2026-12-31']) expect(numDay(dayNum(d))).toBe(d);
    expect(dayNum('')).toBe(0);
    expect(numDay(0)).toBe('');
  });
});

describe('pack and code', () => {
  it('keeps everything', async () => {
    const b = heavy();
    expect(unpack(JSON.parse(JSON.stringify(pack(b))))).toEqual(b);
    expect(await decode(await encode(b))).toEqual(b);
    expect(await decode(await encode(b, dict), dict)).toEqual(b);
  });
  it('sends a translation only when the dictionary has another one', () => {
    const b = { ...emptyBundle(), words: { a: word('a'), 'žodis1ių': word('žodis1ių', { ru: 'перевод слова 1', en: 'word translation 1' }) } };
    const words = pack(b, { ...dict, a: ['другое', 'other'] })[2];
    expect(words[0]).toEqual(['a', 'žodis1ių']);
    expect(words[4]).toEqual([['ru a', 'en a'], 0]);
    // Without the dictionary a bare word cannot be shown, so it is skipped.
    expect(unpack(pack(b, dict))!.words).toEqual({ a: b.words.a });
  });
  it('reads a whole link and a file with spaces', async () => {
    const b = heavy();
    const code = await encode(b);
    expect(await decode(`https://example.org/ru/transfer/#p=${code}`)).toEqual(b);
    expect(await decode(`\n${code}\n`)).toEqual(b);
  });
  it('says null for anything else', async () => {
    for (const x of ['', 'hello world', 'abc', '#p=!!', 'eyJ2IjoxfQ']) expect(await decode(x)).toBeNull();
    expect(unpack({ v: 1 })).toBeNull();
    expect(unpack([3, {}, [], [], [], []])).toBeNull();
  });
  it('reads a code made before the "By ear" game', () => {
    expect(unpack([1, {}, [], [], [], ['a']])).toMatchObject({ asked: ['a'], listen: [] });
  });
  it('skips broken columns but keeps the times of the rest', () => {
    const b = unpack([2, [['a', 'b', 'c'], [2, 9, 2], [0, 0, 0], [1, 1, 1], [0, 0, 0], [10, 20, 30], [0, 0, ['x']]], [['w'], [1]], [], [], []])!;
    expect(Object.keys(b.log)).toEqual(['a', 'c']);
    expect(b.log.c.at - b.log.a.at).toBe(50 * 60_000);
    expect(b.log.c.wrong).toEqual(['x']);
    expect(b.words).toEqual({});
  });
  it('reads form 1, where every task had its full time', () => {
    const b = unpack([1, { a: [2, 0, 1, 0, 500], b: [2, 0, 1, 0, 300] }, [], [], [], []])!;
    expect(b.log.a.at - b.log.b.at).toBe(200 * 60_000);
  });
  it('keeps the times when the tasks are not in the order of the answers', () => {
    const b = { ...emptyBundle(), log: { late: log({ at: 1_700_000_640_000 }), early: log(), same: log() } };
    expect(unpack(pack(b))).toEqual(b);
  });
  it('skips broken entries', () => {
    const b = unpack([1, { a: [0, 1, 0, 0, 5, 'x'], b: ['no'], c: [9, 0, 0, 0, 0] }, [['w', 9, 1, 1, 'ru', 'en'], [1, 2], ['u', 1, 1, 1]], [1, 'x'], ['first', 3], 'no']);
    expect(Object.keys(b!.log)).toEqual(['a']);
    expect(b!.words.w.box).toBe(4);
    expect(b!.days).toEqual(['2020-01-01']);
    expect(b!.badges).toEqual(['first']);
    expect(b!.asked).toEqual([]);
  });
  it('a month of normal use fits in a QR code a phone camera reads from a screen', async () => {
    const b = heavy();
    const few = { ...b, log: Object.fromEntries(Object.entries(b.log).slice(0, 40)), words: Object.fromEntries(Object.entries(b.words).slice(0, 40)), days: b.days.slice(0, 20) };
    const link = `https://tiltas-edu.github.io/ru/transfer/#p=${await encode(few, dict)}`;
    expect(qr(link, { ecc: 'L', maxVersion: QR_MAX_VERSION }).version).toBeLessThanOrEqual(QR_MAX_VERSION);
  });
  // Every task tried: grows with the content. 4 096 characters is one Telegram message; when this fails,
  // make the code shorter (src/lib/transfer.ts) rather than raising the limit.
  it('a heavy user still gets a link short enough for a messenger', async () => {
    expect((await encode(heavy(), dict)).length).toBeLessThan(4096);
  });
});

describe('merge', () => {
  it('takes the newer answer of a task but keeps mistakes and reading alone', () => {
    const a = { ...emptyBundle(), log: { t: log({ state: 'review', mistakes: 3, own: true, at: 100 * 60_000 }), only: log() } };
    const b = { ...emptyBundle(), log: { t: log({ state: 'solved', mistakes: 1, at: 200 * 60_000 }) } };
    const m = merge(a, b);
    expect(m.log.t).toMatchObject({ state: 'solved', mistakes: 3, own: true });
    expect(m.log.only).toEqual(log());
    expect(merge(b, a).log.t.state).toBe('solved');
  });
  it('keeps the word card that went further', () => {
    const a = { ...emptyBundle(), words: { x: word('x', { box: 3, added: Date.UTC(2026, 1, 5) }), y: word('y') } };
    const b = { ...emptyBundle(), words: { x: word('x', { box: 1, added: Date.UTC(2026, 1, 2) }), z: word('z') } };
    const m = merge(a, b);
    expect(Object.keys(m.words).sort()).toEqual(['x', 'y', 'z']);
    expect(m.words.x).toMatchObject({ box: 3, added: Date.UTC(2026, 1, 2) });
  });
  it('adds days, medals and trainer tasks once', () => {
    const m = merge({ ...emptyBundle(), days: ['2026-12-01'], badges: ['first'], asked: ['a'] }, { ...emptyBundle(), days: ['2026-12-01', '2026-12-02'], badges: ['words', 'first'], asked: ['b'] });
    expect(m).toMatchObject({ days: ['2026-12-01', '2026-12-02'], badges: ['first', 'words'], asked: ['a', 'b'] });
  });
  it('counts what a bundle holds', () => {
    expect(isEmpty(emptyBundle())).toBe(true);
    expect(summary(heavy())).toMatchObject({ tasks: taskIds.length, words: 150, known: 60, asked: 40, days: 56 });
  });
});
