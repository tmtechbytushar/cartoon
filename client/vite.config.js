import { createRequire } from 'node:module';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Scenes, characters, props and ready stories as one file with its content hash in the name.
 * A device downloads it once and keeps it until the content really changes; the Node app is not asked.
 */
function catalogFile() {
  const id = 'virtual:catalog-url';
  let build = false;
  return {
    name: 'catalog-file',
    configResolved(c) {
      build = c.command === 'build';
    },
    resolveId: (s) => (s === id ? `\0${id}` : null),
    load(s) {
      if (s !== `\0${id}`) return null;
      if (!build) return "export default '/api/v1/catalog';";
      const seed = createRequire(import.meta.url)('../server/seedData.js');
      const ref = this.emitFile({
        type: 'asset',
        name: 'catalog.json',
        source: JSON.stringify({
          scenes: seed.SCENES,
          characters: seed.CHARACTERS,
          actions: seed.ACTIONS,
          expressions: seed.EXPRESSIONS,
          props: seed.PROPS_CATALOG,
          templates: seed.DEFAULT_TEMPLATES,
        }),
      });
      return `export default import.meta.ROLLUP_FILE_URL_${ref};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), catalogFile()],
  build: {
    rollupOptions: {
      output: {
        // Separate files, so an update only makes devices fetch the part that changed
        manualChunks(file) {
          if (file.includes('node_modules')) return 'vendor';
          if (/src[\\/]engine[\\/]/.test(file)) return 'engine';
          return undefined;
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
