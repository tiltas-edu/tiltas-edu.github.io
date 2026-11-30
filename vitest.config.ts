import { defineConfig } from 'vitest/config';

// tokens.css is read as text by contrast.test.ts; Vitest skips CSS files unless they are listed here.
export default defineConfig({ test: { css: { include: [/tokens\.css/] } } });
