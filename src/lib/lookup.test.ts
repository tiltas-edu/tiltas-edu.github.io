import { describe, expect, it } from 'vitest';
import { base, bases, matches, tokenize } from './lookup';
import { frequency } from './frequency';
import type { RankedWord } from './pos';
import oneWord from '../data/one-word-pairs.json';
import { variant, type WordPair } from './oneword';
import taskWordsData from '../data/task-words.json';
import type { GlossaryTerm, TaskWord } from './lookup';

const taskWords = taskWordsData as TaskWord[];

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

describe('checked words of our own tasks', () => {
  const lemma = (text: string, word: string) => {
    const { tokens, entries } = tokenize(text, frequency.words, [{ lt: 'stiklas', ru: 'стекло', en: 'glass' }], [], taskWords);
    const t = tokens.find((x) => x.t === word)!;
    return t.w === undefined ? null : entries[t.w].lemma;
  };
  it('win over a guess by the ending and over a glossary term', () => {
    expect(lemma('Keliais kilogramais daugiau?', 'Keliais')).toBe('keli');
    expect(lemma('Kiek metų?', 'metų')).toBe('metai');
    expect(lemma('Ženklas sakinio gale.', 'gale')).toBe('galas');
    expect(lemma('Stiklinė nukrito.', 'Stiklinė')).toBe('stiklinė');
  });
  it('keep a "not" and the right person', () => {
    expect(lemma('Kuri medžiaga netinka?', 'netinka')).toBe('netikti');
    expect(lemma('Bendruomenė, kuri jį atsivežė.', 'jį')).toBe('jis');
  });
  it('take the meaning of the topic for a ranked word', () => {
    const { entries } = tokenize('reiškinys', frequency.words, [{ lt: 'reiškinys', ru: 'явление', en: 'phenomenon' }], [], taskWords);
    expect(entries[0]).toMatchObject({ lemma: 'reiškinys', ru: 'явление' });
  });
  it('tells a year from metres and reads both parts of km/h', () => {
    expect(lemma('2021 m. Lietuvoje', 'm')).toBe('metai');
    expect(lemma('Ilgis 2021 m, ne daugiau.', 'm')).toBe('metras');
    expect(lemma('Eina 5 km/h greičiu.', 'h')).toBe('valanda');
  });
  it('leaves pieces of a word with a gap plain', () => {
    expect(lemma('Močiutė ke…davo blynų.', 'davo')).toBeNull();
  });
  it('have a translation, their own or from the ranking, and each form once', () => {
    for (const w of taskWords) {
      const ranked = frequency.words.some((x) => x.lemma === w.lemma);
      expect(!!(w.ru && w.en) || ranked, w.lemma).toBe(true);
    }
    const forms = taskWords.flatMap((w) => w.forms);
    expect(forms.filter((f, i) => forms.indexOf(f) !== i)).toEqual([]);
  });

  interface Task { lt: string; topic: string }
  const tasks = import.meta.glob<Task>('../content/tasks/*.json', { eager: true, import: 'default' });
  // The texts of the "One word changes it all" game are tappable too.
  const pairs = Object.fromEntries((oneWord as WordPair[]).flatMap((p) => ([0, 1] as const).map((n) => [`one-word/${p.id}-${n}`, { lt: variant(p.lt, n), topic: p.topic }])));
  const glossaries = import.meta.glob<{ terms: GlossaryTerm[] }>('../content/glossary/*.json', { eager: true, import: 'default' });
  const termsOf = (id: string) => glossaries[`../content/glossary/${id}.json`]?.terms ?? [];
  const missing = new Set<string>();
  const guessed: Record<string, string> = {};
  for (const [path, t] of Object.entries({ ...tasks, ...pairs })) {
    const { tokens, entries } = tokenize(t.lt, frequency.words, [t.topic, 'task-wording', 'small-words'].flatMap(termsOf), [], taskWords);
    let at = 0;
    for (const k of tokens) {
      const gap = t.lt[at - 1] === '…' || t.lt[at + k.t.length] === '…';
      const start = /(^|[.!?:„"«]\s*)$/.test(t.lt.slice(0, at));
      at += k.t.length;
      if (!/\p{L}/u.test(k.t)) continue;
      const word = k.t.toLowerCase();
      if (k.w === undefined) {
        // One letter is an unknown (x), a capital inside a sentence a name.
        if (!gap && k.t.length > 1 && (start || !/^\p{Lu}/u.test(k.t))) missing.add(`${k.t} (${path.split('/').pop()})`);
        continue;
      }
      const e = entries[k.w];
      const known = taskWords.some((w) => w.forms.includes(word))
        || frequency.words.some((w) => w.lemma === e.lemma && [w.lemma, ...w.forms].some((f) => f.toLowerCase() === word));
      if (!known && word !== e.lemma.toLowerCase()) guessed[word] = `${e.lemma} = ${e.ru}`;
    }
  }
  // Names that open a sentence.
  const NAMES = ['Ugnė', 'Ugne', 'Tomas', 'Ema', 'Ieva', 'Jonas', 'Rūta', 'Mantas', 'Lina', 'Rokas', 'Gabijos', 'Ignui', 'Petraičiai', 'Lukas'];
  it('every word of every task has a translation, names aside (else add it to src/data/task-words.json)', () => {
    expect([...missing].filter((m) => !NAMES.includes(m.split(' ')[0]))).toEqual([]);
  });
  // A guess by the ending can be wrong ("keliais" is not "kelias"). Read every new line of the snapshot before
  // `npx vitest run -u`; a wrong one goes into src/data/task-words.json.
  it('guessed words are the ones a person has read', () => {
    expect(Object.entries(guessed).map(([w, e]) => `${w} → ${e}`).sort()).toMatchSnapshot();
  });
});
