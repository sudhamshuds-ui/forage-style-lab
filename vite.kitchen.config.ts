import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Builds the kitchen page on its own (for publishing it as a private preview):
 *   npx vite build --config vite.kitchen.config.ts
 * The page lands in dist-kitchen/kitchen.html with its script and styles beside it.
 */
export default defineConfig({
  plugins: [react()],
  // The kitchen's cooks (src/kitchen/cooks): dishes are made beside the page, in modules of their own.
  worker: { format: 'es' },
  build: {
    assetsInlineLimit: 65536,
    outDir: 'dist-kitchen',
    emptyOutDir: true,
    // (One stylesheet: the preview has it inside the page.)
    cssCodeSplit: false,
    rolldownOptions: { input: 'kitchen.html' },
  },
});
