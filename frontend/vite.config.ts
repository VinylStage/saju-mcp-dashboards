import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/chart.js')) {
            return 'chartjs';
          }
          return undefined;
        }
      }
    },
    chunkSizeWarningLimit: 1000,
  }
});
