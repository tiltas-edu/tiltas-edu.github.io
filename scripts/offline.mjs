// Astro integration: after the build, writes dist/sw.js = the list of every kept file with its content hash
// (src/lib/offline.ts) + the worker code (scripts/sw.js). Hashes let a phone download only what changed.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { offlineFiles, offlineVersion } from '../src/lib/offline.ts';

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

export default function offline() {
  let base = '';
  return {
    name: 'tiltas-offline',
    hooks: {
      'astro:config:done': ({ config }) => { base = config.base.replace(/\/$/, ''); },
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const hashes = {};
        for (const f of walk(root)) {
          hashes[relative(root, f).split(sep).join('/')] = createHash('sha256').update(readFileSync(f)).digest('base64url').slice(0, 10);
        }
        const files = offlineFiles(hashes, base);
        const head = `const BASE = ${JSON.stringify(base)};\nconst VERSION = ${JSON.stringify(offlineVersion(files))};\nconst FILES = ${JSON.stringify(files)};\n`;
        writeFileSync(join(root, 'sw.js'), head + readFileSync(new URL('./sw.js', import.meta.url), 'utf8'));
        logger.info(`sw.js: ${Object.keys(files).length} files kept for offline use`);
      },
    },
  };
}
