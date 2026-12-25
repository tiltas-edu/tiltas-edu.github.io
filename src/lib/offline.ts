// Which built files a phone keeps for offline use, and under which URL. Pure, tested in offline.test.ts;
// scripts/offline.mjs hashes the build and writes them into sw.js.

/** A file of the build (relative to dist, "/" separated) -> the URL the browser asks for; null when not kept. */
export function fileUrl(file: string, base: string): string | null {
  // About 6 MB of word recordings: loaded on a tap, not saved with the site.
  if (file.startsWith('audio/')) return null;
  if (file === 'sw.js' || file.endsWith('.map') || file.startsWith('.')) return null;
  if (file === 'index.html') return `${base}/`;
  if (file.endsWith('/index.html')) return `${base}/${file.slice(0, -'index.html'.length)}`;
  return `${base}/${file}`;
}

/** File -> content hash  becomes  URL -> content hash, sorted, so equal builds give equal service workers. */
export function offlineFiles(hashes: Record<string, string>, base: string): Record<string, string> {
  const out: [string, string][] = [];
  for (const [file, hash] of Object.entries(hashes)) {
    const url = fileUrl(file, base);
    if (url) out.push([url, hash]);
  }
  return Object.fromEntries(out.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/** A short version of the whole set: changes when any kept file changes, so the phone updates its copy. */
export function offlineVersion(files: Record<string, string>): string {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(files)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
