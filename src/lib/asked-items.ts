// Build time only: every task with an `asked` block, its text split for tap-a-word like on the task page.
// Used by the "What is asked?" trainer and the "Explain it to me" game.
import { getCollection } from 'astro:content';
import { base, type Lang } from '../i18n/ui';
import { frequency } from './frequency';
import { tokenize } from './lookup';
import { taskAudio } from './speech';
import taskWords from '../data/task-words.json';
import taskSaid from '../data/task-said.json';

const said: Record<string, string[][]> = taskSaid;
const general = ['task-wording', 'small-words'];

export async function askedItems(lang: Lang) {
  const glossaries = await getCollection('glossary');
  return (await getCollection('tasks'))
    .filter((x) => x.data.asked)
    .map(({ id, data: d }) => {
      const terms = glossaries
        .filter((g) => g.id === d.topic || general.includes(g.id))
        .sort((a, b) => Number(b.id === d.topic) - Number(a.id === d.topic))
        .flatMap((g) => g.data.terms);
      return {
        data: d,
        asked: d.asked!,
        id,
        href: `${base}/${lang}/tasks/${id}/`,
        ...tokenize(d.lt, frequency.words, terms, [], taskWords),
        say: taskAudio(d.lt, said[id]),
        translation: d.translation[lang],
        what: d.asked!.what[lang],
      };
    });
}
