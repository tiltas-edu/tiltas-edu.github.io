// Every word, term, task text and answer option with a "Listen" button, as JSON [{ id, text }] for make.py.
import { readFileSync, readdirSync } from 'node:fs';
import { audioId, spoken, spokenTask, voicedOptions } from '../../src/lib/speech.ts';
import { saidOf, variant, wordsOf } from '../../src/lib/oneword.ts';
import { LADDERS } from '../../src/lib/units.ts';

const json = (path) => JSON.parse(readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8'));
const terms = readdirSync(new URL('../../src/content/glossary/', import.meta.url)).flatMap((f) => json(`content/glossary/${f}`).terms.map((t) => t.lt));
const said = json('data/task-said.json');
const tasks = readdirSync(new URL('../../src/content/tasks/', import.meta.url)).flatMap((f) => spokenTask(json(`content/tasks/${f}`).lt, said[f.replace('.json', '')]) ?? []);
const oneWord = json('data/one-word-pairs.json').flatMap((p) => [...wordsOf(p.lt), ...[0, 1].map((n) => spokenTask(variant(p.lt, n), saidOf(p, n)))]);
const options = readdirSync(new URL('../../src/content/tasks/', import.meta.url)).flatMap((f) => voicedOptions(json(`content/tasks/${f}`)).map(([, said]) => said));
const all = [...tasks, ...oneWord, ...options, ...terms, ...json('data/word-frequency.json').words.map((w) => w.lemma), ...json('data/task-words.json').map((w) => w.lemma), ...Object.values(LADDERS).flat().map((u) => u.name.lt), 'centas', 'euras', 'valanda'];
console.log(JSON.stringify([...new Map(all.map((lt) => [audioId(lt), { id: audioId(lt), text: spoken(lt) }])).values()]));
