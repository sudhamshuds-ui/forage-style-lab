import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // React is used by the UI prototypes (prototypes/dock.html); the Style Lab itself is plain TypeScript.
  plugins: [react()],
  // The kitchen's cooks (src/kitchen/cooks): dishes are made beside the page, in modules of their own.
  worker: { format: 'es' },
  // Small files (the Geist Serif font, 47 KB) are built into the page itself, so the
  // single-file previews work too.
  build: {
    assetsInlineLimit: 65536,
    // Two pages on one site: the Style Lab at the address itself, the kitchen at /kitchen.html.
    // (What they share stays out of either page's own script: the kitchen's is small and fetches the rest itself, and with
    // the shared parts in the Style Lab's, opening the kitchen ran the Style Lab.)
    rollupOptions: { input: { main: 'index.html', kitchen: 'kitchen.html' }, preserveEntrySignatures: 'strict' },
  },
  server: {
    // Use the port we are given (so several dev servers can run side by side), else 5173.
    port: Number(process.env.PORT) || 5173,
  },
});
