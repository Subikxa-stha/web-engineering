import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    visualizer({ filename: 'dist/stats.html', gzipSize: true, open: false }),
  ],
  build: {
    sourcemap: true,
    chunkSizeWarningLimit: 250, // kB; fail our own review above this
    // Vite 8 is powered by Rolldown. `rollupOptions`/`manualChunks` still work
    // as deprecated compatibility aliases, but the supported API is
    // `rolldownOptions.output.codeSplitting`.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'router',
              test: /node_modules[\\/](react-router|react-router-dom)[\\/]/,
              priority: 25,
            },
            {
              name: 'query',
              test: /node_modules[\\/]@tanstack[\\/](react-query|query-core)[\\/]/,
              priority: 20,
            },
            {
              name: 'charts',
              // Lazily loaded by the "Show activity chart" button.
              test: /node_modules[\\/](chart\.js|react-chartjs-2)[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
});
