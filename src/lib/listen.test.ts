import { describe, expect, it } from 'vitest';
import { seeded } from './pairs';
import { ROUND, listenRound, pairId, type Pair } from './listen';
import { translate } from './words';
import { audioId } from './speech';
import { frequency } from './frequency';
import raw from '../data/listen-pairs.json';
import taskWords from '../data/task-words.json';
import type { GlossaryTerm, TaskWord } from './lookup';

const glossaries = import.meta.glob<{ terms: GlossaryTerm[] }>('../content/glossary/*.json', { eager: true, import: 'default' });
const terms = Object.values(glossaries).flatMap((g) => g.terms);
const files = Object.keys(import.meta.glob('../../public/audio/*.mp3')).join(' ');
const pairs = raw.map((p) => p.map((w) => translate(w, terms, taskWords as TaskWord[], frequency.words))) as Pair[];

describe('listening pairs', () => {
  it('have a translation, a recording, and differ in both languages', () => {
    for (const [i, p] of pairs.entries()) {
      for (const [j, w] of p.entries()) {
        expect(w, raw[i][j]).not.toBeNull();
        expect(files, w.lt).toContain(`/${audioId(w.lt)}.mp3`);
      }
      expect(p[0].ru, pairId(p)).not.toBe(p[1].ru);
      expect(p[0].en, pairId(p)).not.toBe(p[1].en);
    }
    expect(new Set(pairs.map(pairId)).size).toBe(pairs.length);
  });
});

describe('a round', () => {
  it('asks different pairs, with one right meaning among four', () => {
    for (let s = 0; s < 200; s++) {
      const r = listenRound(pairs, [], seeded(`r${s}`));
      expect(new Set(r.map((x) => pairId(x.pair))).size).toBe(ROUND);
      for (const x of r) {
        expect(x.shown).toHaveLength(2);
        for (const l of ['ru', 'en'] as const) expect(new Set(x.meanings.map((m) => m[l])).size, pairId(x.pair)).toBe(4);
        expect(x.meanings).toContain(x.pair[x.said]);
      }
    }
  });
  it('brings the pairs not yet right first', () => {
    const done = pairs.slice(3).map(pairId);
    const ids = listenRound(pairs, done, seeded('a')).slice(0, 3).map((x) => pairId(x.pair));
    expect(ids.sort()).toEqual(pairs.slice(0, 3).map(pairId).sort());
  });
});
