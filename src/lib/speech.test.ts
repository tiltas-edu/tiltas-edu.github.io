import { describe, expect, it } from 'vitest';
import { audioId, spoken, spokenOption, spokenTask, voicedOptions } from './speech';
import { unitEntries } from './lookup';
import { frequency } from './frequency';
import taskWords from '../data/task-words.json';
import taskSaid from '../data/task-said.json';
import oneWord from '../data/one-word-pairs.json';
import { saidOf, variant, wordsOf } from './oneword';
import stress from '../../scripts/voice/stress.json';

const glossaries = import.meta.glob<{ terms: { lt: string }[] }>('../content/glossary/*.json', { eager: true, import: 'default' });
const said: Record<string, string[][]> = taskSaid;
interface Task { lt: string; topic: string; group: string; choices?: string[]; pairs?: { lt: string; to: string }[] }
const tasks = Object.entries(import.meta.glob<Task>('../content/tasks/*.json', { eager: true, import: 'default' }))
  .map(([path, t]) => ({ id: path.split('/').pop()!.replace('.json', ''), ...t }));
const options = tasks.flatMap((t) => voicedOptions(t).map(([, words]) => words));
const pairTexts = oneWord.flatMap((p) => ([0, 1] as const).map((n) => spokenTask(variant(p.lt, n), saidOf(p, n))!));
const texts = tasks.flatMap((t) => spokenTask(t.lt, said[t.id]) ?? []);
const all = [...new Set([
  ...texts,
  ...Object.values(glossaries).flatMap((g) => g.terms.map((t) => t.lt)),
  ...oneWord.flatMap((p) => wordsOf(p.lt)), ...pairTexts, ...options,
  ...frequency.words.map((w) => w.lemma), ...taskWords.map((w) => w.lemma), ...unitEntries().map((u) => u.lemma),
])];

// File names only, nothing is loaded.
const files = Object.keys(import.meta.glob('../../public/audio/*.mp3')).map((f) => f.split('/').pop()!.replace('.mp3', ''));

describe('what is said', () => {
  it('leaves out brackets and reads both forms', () => {
    expect(spoken('daugiskaita (dgs.)')).toBe('daugiskaita');
    expect(spoken('kuris / kuri')).toBe('kuris, kuri');
    expect(spoken('po 2 h')).toBe('po dviejų valandų');
  });
  it('has no digits or signs left in any word', () => {
    expect(all.filter((w) => /[\d()/²³]/.test(spoken(w)))).toEqual([]);
  });
  it('is the same recording for the same words, and another one for others', () => {
    expect(audioId('Plotas')).toBe(audioId('plotas'));
    const byId = new Map<string, string>();
    for (const w of all) {
      const said = spoken(w).toLowerCase();
      expect(byId.get(audioId(w)) ?? said, w).toBe(said);
      byId.set(audioId(w), said);
    }
  });
});

// The value of a number written in words, any case and gender: "dvidešimt penkioms" is 25.
const STEMS: [RegExp, number][] = [
  [/^nul/, 0], [/^vienuolik/, 11], [/^dvylik/, 12], [/^trylik/, 13], [/^keturiolik/, 14], [/^penkiolik/, 15], [/^šešiolik/, 16],
  [/^septyniolik/, 17], [/^aštuoniolik/, 18], [/^devyniolik/, 19], [/^dvidešim[tč]/, 20], [/^trisdešim[tč]/, 30], [/^keturiasdešim[tč]/, 40],
  [/^penkiasdešim[tč]/, 50], [/^šešiasdešim[tč]/, 60], [/^septyniasdešim[tč]/, 70], [/^aštuoniasdešim[tč]/, 80], [/^devyniasdešim[tč]/, 90],
  [/^dešim[tč]/, 10], [/^(vien|pirm)/, 1], [/^(du$|dvi$|dvie|dvej)/, 2], [/^(tr[iy]s$|trij|trim|trej)/, 3], [/^ketur/, 4], [/^penk/, 5], [/^šeš/, 6],
  [/^septyn/, 7], [/^aštuon/, 8], [/^devyn|^devint/, 9],
];
/** Every number of the words, in order; "du kilogramai trys šimtai" is two numbers, 2 and 300. */
function numbers(words: string) {
  const out: number[] = [];
  let sum: number | null = null;
  let part = 0;
  for (const w of words.toLowerCase().match(/\p{L}+|,/gu) ?? []) {
    const n = STEMS.find(([re]) => re.test(w))?.[1];
    if (/^šimt/.test(w)) { part = (part || 1) * 100; sum ??= 0; }
    else if (/^tūkstan/.test(w)) { sum = (sum ?? 0) + (part || 1) * 1000; part = 0; }
    else if (n !== undefined) { part += n; sum ??= 0; }
    else { if (sum !== null) out.push(sum + part); sum = null; part = 0; }
  }
  if (sum !== null) out.push(sum + part);
  return out;
}

describe('a task read aloud', () => {
  it('is skipped when the text has a gap', () => {
    expect(spokenTask('Miške gyvena daug …')).toBeNull();
  });
  it('replaces numbers in their order and makes a pause of a dash', () => {
    expect(spokenTask('Ilgis – 5 cm, o plotis 5 cm.', [['5 cm', 'penki centimetrai'], ['5 cm', 'penki centimetrai']]))
      .toBe('Ilgis, penki centimetrai, o plotis penki centimetrai.');
    expect(() => spokenTask('Ilgis 5 cm.', [['6 cm', 'šeši centimetrai']])).toThrow();
  });
  it('has no digits, signs or units left (else add them to task-said.json)', () => {
    expect([...texts, ...pairTexts, ...options].filter((t) => /[^\p{L}\s.,?!:-]|(^|[^\p{L}])(mm|cm|dm|m|km|g|kg|t|l|ml|h|min|val|ct|eur|x|y)([^\p{L}]|$)/iu.test(t))).toEqual([]);
  });
  it('says the numbers of the text', () => {
    expect(numbers('du kilogramai trys šimtai gramų')).toEqual([2, 300]);
    expect(numbers('šimtas aštuoniasdešimt trys tūkstančiai keturi šimtai dvidešimt vienas')).toEqual([183421]);
    const fractions = /\d\/\d/;
    const lists = [...Object.entries(said), ...oneWord.flatMap((p) => ([0, 1] as const).map((n) => [p.id, saidOf(p, n) ?? []] as [string, string[][]]))];
    for (const [id, list] of lists) for (const [from, to] of list) {
      if (fractions.test(from)) continue;
      const digits = (from.replace(/(\d) (?=\d{3}(?!\d))/g, '$1').match(/\d+/g) ?? []).map(Number);
      expect(numbers(to), `${id}: ${from} = ${to}`).toEqual(digits);
    }
  });
  it('has words only for tasks that exist', () => {
    const ids = new Set(tasks.map((t) => t.id));
    expect(Object.keys(said).filter((id) => !ids.has(id))).toEqual([]);
  });
});

describe('an answer option read aloud', () => {
  it('is skipped when there is no word in it', () => {
    expect(['24 cm²', '48 cm²', '6 · 7', 'cm²', '+', 'p', '-ių', 'daug vaik…', '11 val. 15 min.'].map(spokenOption)).toEqual(Array(9).fill(null));
  });
  it('says abbreviations and brackets in full', () => {
    expect(spokenOption('dgs. I asm.')).toBe('daugiskaita, pirmasis asmuo');
    expect(spokenOption('Vardininkas (kas?)')).toBe('Vardininkas, kas?');
  });
  it('is silent in spelling tasks, where some options are misspelt on purpose', () => {
    const misspelt = ['vežtavo', 'statidavo', 'statėdavo', 'knygu', 'Tebdavo'];
    expect(options.filter((o) => misspelt.some((m) => o.includes(m)))).toEqual([]);
  });
  it('has all or none of the options that are words, so the button does not point at one of them', () => {
    for (const t of tasks) {
      const n = voicedOptions(t).filter(([o]) => t.choices?.includes(o)).length;
      if (t.choices) expect([0, t.choices.length], t.id).toContain(n);
    }
  });
});

describe('recordings', () => {
  it('exist for every word with a "Listen" button (else run scripts/voice/make.py)', () => {
    expect(all.filter((w) => !files.includes(audioId(w)))).toEqual([]);
  });
  it('have no leftovers', () => {
    const ids = new Set(all.map(audioId));
    expect(files.filter((f) => !ids.has(f))).toEqual([]);
  });
  it('stress.json marks exactly one letter of each word', () => {
    for (const [w, marked] of Object.entries(stress)) {
      const d = marked.normalize('NFD');
      expect(d.replace(/[\u0300\u0301\u0303]/g, '').normalize('NFC'), w).toBe(w);
      expect(d.match(/[\u0300\u0301\u0303]/g), w).toHaveLength(1);
    }
  });
});
