import { describe, expect, it } from 'vitest';
import { base, bases, matches, tokenize } from './lookup';
import { frequency } from './frequency';
import type { RankedWord } from './pos';

const w = (lemma: string, forms: string[], tasks = 5, pos = 'verb'): RankedWord => ({ lemma, pos, ru: lemma + '-ru', en: lemma + '-en', forms, tasks, bySubject: {} });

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

describe('forms the textbooks did not use', () => {
  const words = [
    w('gauti', ['gauname', 'gavo'], 9), w('pirmas', ['pirmo', 'pirmą'], 7, 'num'), w('metai', ['metais', 'metus'], 5, 'noun'),
    w('dar', ['dar'], 30, 'adv'), w('pas', ['pas'], 4, 'prep'), w('daryti', ['daryk'], 6),
  ];
  const lemma = (text: string, word: string) => {
    const { tokens, entries } = tokenize(text, words, [{ lt: 'vakar', ru: 'вчера', en: 'yesterday' }]);
    const t = tokens.find((x) => x.t === word)!;
    return t.w === undefined ? null : entries[t.w].lemma;
  };

  it('strips a known ending', () => {
    expect(base('metų')).toBe('met');
    expect(base('pirmasis')).toBe('pirm');
    expect(bases(words[0])).toContain('gaus');
    expect(bases(words[5])).toContain('darys');
  });
  it('finds the dictionary form itself, other cases, definite adjectives and the future', () => {
    expect(lemma('Ką gauti?', 'gauti')).toBe('gauti');
    expect(lemma('Po dvejų metų.', 'metų')).toBe('metai');
    expect(lemma('Pirmasis traukinys.', 'Pirmasis')).toBe('pirmas');
    expect(lemma('Kiek gausime?', 'gausime')).toBe('gauti');
    expect(lemma('Ką darysi?', 'darysi')).toBe('daryti');
  });
  it('never adds endings to words that do not change', () => {
    expect(lemma('Ką jis daro?', 'daro')).toBeNull();
    expect(lemma('Pametei pasą.', 'pasą')).toBeNull();
    expect(lemma('Vieną vakarą.', 'vakarą')).toBeNull();
    expect(lemma('Tai buvo vakar.', 'vakar')).toBe('vakar');
  });
  it('leaves names inside a sentence plain', () => {
    expect(lemma('Taip. Pirmasis traukinys.', 'Pirmasis')).toBe('pirmas');
    expect(lemma('Draugas Metas atėjo.', 'Metas')).toBeNull();
  });
  it('explains a unit only after a number', () => {
    const { tokens, entries } = tokenize('Ilgis 20 cm, masė 3 kg, kaina 50 ct. Kas yra cm?', [], []);
    const units = tokens.filter((t) => t.w !== undefined).map((t) => `${t.t}:${entries[t.w!].lemma}`);
    expect(units).toEqual(['cm:centimetras', 'kg:kilogramas', 'ct:centas']);
  });
});

describe('matches a glossary term in the text', () => {
  it('finds other cases of a short noun or adjective', () => {
    for (const [term, token] of [['bankas', 'banko'], ['sodas', 'sodo'], ['kampas', 'kampus'], ['obelis', 'obelys'], ['lygus', 'lygias'], ['plotas', 'plotą']])
      expect(matches(term, token), `${term} ~ ${token}`).toBe(true);
  });
  it('does not take a look-alike word or a longer word for it', () => {
    for (const [term, token] of [['plotas', 'plotis'], ['plotis', 'plotas'], ['plotis', 'plotą'], ['kubas', 'kubeliai'], ['daržas', 'darželio'], ['lygus', 'lygti'], ['kuris', 'kur']])
      expect(matches(term, token), `${term} ≁ ${token}`).toBe(false);
  });
});
