import { getCollection } from 'astro:content';
import { frequency } from '../lib/frequency';

// What the medal rail needs on every page, fetched once instead of inlined into each page:
// task ids with their group, and the 100 most frequent words (for "I know N of 100" and "add the next words").
export async function GET() {
  const tasks = (await getCollection('tasks')).map((x) => [x.id, x.data.group]);
  const top = frequency.words.slice(0, 100).map((w) => ({ lemma: w.lemma, ru: w.ru, en: w.en }));
  return new Response(JSON.stringify({ tasks, top }), { headers: { 'Content-Type': 'application/json' } });
}
