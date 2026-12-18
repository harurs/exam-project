import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  root: 'src',
  envDir: import.meta.dirname,
  plugins: [tailwindcss()],
  build: {
    outDir: '../public',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'src/index.html'),
        register: resolve(import.meta.dirname, 'src/register.html'),
        admin: resolve(import.meta.dirname, 'src/admin.html'),
      },
    },
  },
});