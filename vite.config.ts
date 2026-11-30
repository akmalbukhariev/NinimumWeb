import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The shop lives at the root of https://ninimum.uz. In development the API calls go to the live server.
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 5180,
    host: true,
    proxy: {
      '/ninimum/api': { target: 'https://ninimum.uz', changeOrigin: true },
    },
  },
});
