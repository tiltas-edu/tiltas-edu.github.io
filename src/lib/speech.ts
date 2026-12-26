// "Listen" buttons: which recording belongs to a Lithuanian word or term. Pure, tested in speech.test.ts.
// The recordings are made ahead by scripts/voice/make.py and lie in public/audio/<id>.mp3.

// Terms with a number or a sign in them, written the way they are said.
const SAID: Record<string, string> = {
  'padidinsime 2 kartus': 'padidinsime du kartus',
  'po 2 h': 'po dviejų valandų',
  'per 3 h': 'per tris valandas',
};

/** The words to say: no brackets ("daugiskaita (dgs.)"), a pause instead of " / ". */
export const spoken = (lt: string) =>
  SAID[lt] ?? lt.replace(/\s*\([^)]*\)/g, '').replace(/\s+\/\s+/g, ', ').replace(/\s+/g, ' ').trim();

/**
 * A whole task text the way it is read aloud, or null when it has a gap to fill in: reading "ke…davo" would say
 * nothing useful or give the letter away. `said` (src/data/task-said.json) lists, in the order of the text, every
 * number, unit and formula with the words for it in the right case; a dash becomes a short pause.
 */
export function spokenTask(lt: string, said: string[][] = []): string | null {
  if (lt.includes('…')) return null;
  let done = '';
  let rest = lt;
  for (const [from, to] of said) {
    const at = rest.indexOf(from);
    if (at < 0) throw new Error(`task-said.json: "${from}" is not in "${rest}"`);
    done += rest.slice(0, at) + to;
    rest = rest.slice(at + from.length);
  }
  return (done + rest).replace(/[„“]/g, '').replace(/\s+–\s+/g, ', ').replace(/,\s*,/g, ',').replace(/\s+/g, ' ').trim();
}

/** The recording of a task text for its "Listen to the task" button. */
export const taskAudio = (lt: string, said?: string[][]) => {
  const text = spokenTask(lt, said);
  return text === null ? undefined : audioId(text);
};

/** File name of the recording: a short hash, so any letter is safe in a URL. */
export function audioId(lt: string) {
  // cyrb53: 53 bits, no two of our words meet (checked by a test).
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const ch of spoken(lt).toLowerCase().normalize('NFC')) {
    const c = ch.charCodeAt(0);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
