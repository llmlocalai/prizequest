import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
// Relative paths, so the same build runs on a website, inside a phone app and as a hosted page.
export default defineConfig({ base: './', define: { __VISITS__: JSON.stringify(!!process.env.VERCEL) }, plugins: [preact()], build: { target: 'es2022', sourcemap: false, assetsInlineLimit: 0 }, test: { environment: 'node', include: ['tests/**/*.test.ts'] } });
