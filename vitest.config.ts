import { defineConfig } from 'vitest/config';

// tokens.css and palettes.css are read as text by contrast.test.ts; Vitest skips CSS files unless they are listed here.
export default defineConfig({ test: { css: { include: [/(tokens|palettes)\.css/] } } });
