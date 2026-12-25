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
