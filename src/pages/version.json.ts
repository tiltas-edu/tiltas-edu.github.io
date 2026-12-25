import { version } from '../../package.json';

// The version shown in the footer. Kept out of the pages: written into each of them, it would change every page
// with every release, and a phone would download the whole site again (scripts/sw.js compares content hashes).
export const GET = () => new Response(JSON.stringify({ version }), { headers: { 'Content-Type': 'application/json' } });
