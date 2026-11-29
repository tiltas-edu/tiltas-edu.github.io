import { describe, expect, it } from 'vitest';
import { tokenize } from './lookup';
import { frequency } from './frequency';
import type { RankedWord } from './pos';

const w = (lemma: string, forms: string[], tasks = 5): RankedWord => ({ lemma, pos: 'verb', ru: lemma + '-ru', en: lemma + '-en', forms, tasks, bySubject: {} });

describe('tokenize', () => {
  const words = [w('būti', ['yra', 'būti'], 40), w('kiek', ['kiek'], 55)];
  const terms = [{ lt: 'perimetras', ru: 'периметр', en: 'perimeter' }, { lt: 'kiek kainuoja', ru: 'сколько стоит', en: 'how much' }];

  it('keeps the text as written', () => {
    const { tokens } = tokenize('Kiek yra perimetrą, m?', words, terms);
    expect(tokens.map((t) => t.t).join('')).toBe('Kiek yra perimetrą, m?');
  });
  it('finds a word by its form, then by a one-word glossary term', () => {
    const { tokens, entries } = tokenize('Kiek yra perimetrą?', words, terms);
    const of = (s: string) => entries[tokens.find((t) => t.t === s)!.w!];
    expect(of('yra')).toMatchObject({ lemma: 'būti', tasks: 40 });
    expect(of('perimetrą')).toMatchObject({ lemma: 'perimetras', ru: 'периметр' });
    expect(of('perimetrą').tasks).toBeUndefined();
  });
  it('leaves unknown words plain and lists each entry once', () => {
    const { tokens, entries } = tokenize('kiek ir kiek', words, terms);
    expect(tokens.find((t) => t.t === 'ir')!.w).toBeUndefined();
    expect(entries).toHaveLength(1);
  });
  it('marks keywords, with the space inside a phrase', () => {
    const { tokens } = tokenize('Kiek kainuoja obuolys?', words, terms, ['kiek kainuoja']);
    expect(tokens.filter((t) => t.mark).map((t) => t.t)).toEqual(['Kiek', ' ', 'kainuoja']);
  });
});

describe('every task text', () => {
  interface Task { lt: string }
  const files = import.meta.glob<Task>('../content/tasks/*.json', { eager: true, import: 'default' });
  const all = Object.values(files).map((t) => tokenize(t.lt, frequency.words, []));
  it('has most of its words tappable from the frequency list alone', () => {
    const toks = all.flatMap((x) => x.tokens).filter((t) => /\p{L}/u.test(t.t));
    const known = toks.filter((t) => t.w !== undefined).length;
    expect(known / toks.length).toBeGreaterThan(0.5);
  });
});
