// Every word and term with a "Listen" button, as JSON [{ id, text }] for make.py.
import { readFileSync, readdirSync } from 'node:fs';
import { audioId, spoken } from '../../src/lib/speech.ts';
import { LADDERS } from '../../src/lib/units.ts';

const json = (path) => JSON.parse(readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8'));
const terms = readdirSync(new URL('../../src/content/glossary/', import.meta.url)).flatMap((f) => json(`content/glossary/${f}`).terms.map((t) => t.lt));
const all = [...terms, ...json('data/word-frequency.json').words.map((w) => w.lemma), ...json('data/task-words.json').map((w) => w.lemma), ...Object.values(LADDERS).flat().map((u) => u.name.lt), 'centas', 'euras', 'valanda'];
console.log(JSON.stringify([...new Map(all.map((lt) => [audioId(lt), { id: audioId(lt), text: spoken(lt) }])).values()]));
