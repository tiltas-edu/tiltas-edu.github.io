import { describe, expect, it } from 'vitest';
import { audioId, spoken } from './speech';
import { unitEntries } from './lookup';
import { frequency } from './frequency';
import taskWords from '../data/task-words.json';
import stress from '../../scripts/voice/stress.json';

const glossaries = import.meta.glob<{ terms: { lt: string }[] }>('../content/glossary/*.json', { eager: true, import: 'default' });
const all = [...new Set([
  ...Object.values(glossaries).flatMap((g) => g.terms.map((t) => t.lt)),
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
