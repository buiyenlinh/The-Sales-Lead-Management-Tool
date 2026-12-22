import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const { VITE_API_PROXY_TARGET = 'http://localhost:5137' } = loadEnv(mode, '.', 'VITE_');

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': VITE_API_PROXY_TARGET,
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/testSetup.ts',
      css: true,
    },
  };
});
