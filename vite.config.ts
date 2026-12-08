import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const demo = Boolean(process.env.VITE_DEMO);
export default defineConfig({
  plugins: [react()],
  base: demo ? './' : '/',
  build: { outDir: demo ? 'dist-demo' : 'dist', chunkSizeWarningLimit: 1200 },
});
