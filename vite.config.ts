import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local dev defaults to API port 3030 to avoid clashing with other Node apps
// that grab 3000. Production (inside the Keboola container) sets PORT=3000 via
// supervisord and never reads this file.
const apiPort = process.env.API_PORT || '3030';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': `http://127.0.0.1:${apiPort}`,
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
