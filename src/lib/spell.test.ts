import { describe, expect, it } from 'vitest';
import { seeded } from './pairs';
import { ROUND, canSpell, decoys, item, spellRound, split } from './spell';
import { frequency } from './frequency';
import type { MyWord } from './mywords';

const NOW = new Date(2026, 11, 26, 12).getTime();
const mine = (lemma: string, box: number, due: string): MyWord => ({ lemma, ru: `р ${lemma}`, en: `e ${lemma}`, box, due, added: 1 });
const top = frequency.words.slice(0, 100).map((w) => ({ lt: w.lemma, ru: w.ru, en: w.en }));

describe('parts of a word', () => {
  it('are letters of a short word and pairs of a long one', () => {
    expect(split('plotas')).toEqual(['p', 'l', 'o', 't', 'a', 's']);
    expect(split('apskaičiuoti')).toEqual(['ap', 'sk', 'ai', 'či', 'uo', 'ti']);
    expect(split('perimetras')).toEqual(['pe', 'ri', 'me', 'tr', 'as']);
    expect(split('trikampis')).toEqual(['tr', 'ik', 'am', 'pis']);
  });
  it('always give the word back, with at least 3 tiles to place and no more than 7', () => {
    for (const w of frequency.words.filter((x) => canSpell(x.lemma))) {
      const p = split(w.lemma);
      expect(p.join('')).toBe(w.lemma.normalize('NFC'));
      expect(p.length - 1, w.lemma).toBeGreaterThanOrEqual(3);
      expect(p.length - 1, w.lemma).toBeLessThanOrEqual(7);
    }
  });
  it('leave out phrases, brackets and very short words', () => {
    for (const x of ['ir', 'kuris / kuri', 'daugiskaita (dgs.)', 'kiek kartų']) expect(canSpell(x)).toBe(false);
  });
});

it('wrong tiles look alike and are never right anywhere in the word', () => {
  expect(decoys(['g', 'ė', 'l', 'ė'], seeded('a')).sort()).toEqual(['e', 'ę']);
  for (const w of top.filter((x) => canSpell(x.lt))) for (let s = 0; s < 20; s++) {
    const x = item(w, seeded(`${w.lt}${s}`));
    const extra = [...x.tiles];
    for (const p of x.parts.slice(1)) extra.splice(extra.indexOf(p), 1);
    expect(extra.length).toBeLessThanOrEqual(2);
    for (const e of extra) expect(x.parts, w.lt).not.toContain(e);
  }
});

describe('a round', () => {
  it('starts with own words that are due, then the ones still being learned, then frequent words', () => {
    const words = [mine('plotas', 4, '2027-01-01'), mine('plotis', 1, '2026-12-27'), mine('ilgis', 2, '2026-12-20'), mine('kiek kartų', 0, '2026-12-01')];
    const r = spellRound(words, top, NOW, seeded('x'));
    expect(r).toHaveLength(ROUND);
    expect(r.slice(0, 3).map((x) => x.lt)).toEqual(['ilgis', 'plotis', 'plotas']);
    expect(new Set(r.map((x) => x.lt)).size).toBe(ROUND);
  });
  it('works for a child without own words', () => {
    expect(spellRound([], top, NOW, seeded('y'))).toHaveLength(ROUND);
  });
});
