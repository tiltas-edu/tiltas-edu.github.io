// App icons for the home screen, drawn from public/favicon.svg. Run once after changing the logo:
//   node scripts/icons.mjs
// sharp comes with Astro (image service), so no extra dependency.
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/favicon.svg', 'utf8');
// Full-bleed square with the mark centred inside the 80% safe zone: Android masks it (maskable), iOS rounds it itself.
const full = svg
  .replace('<rect width="64" height="64" rx="14"', '<rect width="64" height="64"')
  .replace('<path ', '<path transform="translate(6.4 12) scale(0.8)" ');

const out = [
  ['public/icon-192.png', svg, 192],
  ['public/icon-512.png', svg, 512],
  ['public/icon-maskable-512.png', full, 512],
  ['public/apple-touch-icon.png', full, 180],
];
for (const [file, src, size] of out) {
  await sharp(Buffer.from(src), { density: (72 * size) / 64 }).resize(size, size).png().toFile(file);
  console.log(file);
}
