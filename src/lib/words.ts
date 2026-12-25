// The translation of a Lithuanian word, from the same sources as a tap on it: glossaries, checked words, ranking.
import type { GlossaryTerm, TaskWord } from './lookup';
import type { RankedWord } from './pos';

export function translate(lt: string, terms: GlossaryTerm[], checked: TaskWord[], ranked: RankedWord[]) {
  const t = terms.find((x) => x.lt === lt) ?? checked.find((x) => x.lemma === lt && x.ru && x.en) ?? ranked.find((x) => x.lemma === lt);
  return t?.ru && t.en ? { lt, ru: t.ru, en: t.en } : null;
}
