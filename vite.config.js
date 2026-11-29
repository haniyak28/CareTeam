import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built app work from any sub-path (e.g. GitHub Pages).
// In development the /api routes are proxied to the CareTeam server (npm run dev starts both).
const api = `http://localhost:${process.env.PORT ?? 3001}`;
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { proxy: { '/api': { target: api, changeOrigin: false } } },
  preview: { proxy: { '/api': { target: api, changeOrigin: false } } },
});
