import { base } from '../i18n/ui';

// Lets a phone add Tiltas to the home screen as an app; the service worker (scripts/offline.mjs) makes it work offline.
// Colours are the logo teal and the pastel page background (src/styles/tokens.css: --c-brand, --c-bg).
export function GET() {
  const manifest = {
    name: 'Tiltas',
    short_name: 'Tiltas',
    description: 'Школьная программа без языкового барьера · School curriculum without the language barrier',
    start_url: `${base}/`,
    scope: `${base}/`,
    display: 'standalone',
    theme_color: '#29705f',
    background_color: '#f7efe3',
    icons: [
      { src: `${base}/favicon.svg`, sizes: 'any', type: 'image/svg+xml' },
      { src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${base}/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/manifest+json' } });
}
