import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const root = import.meta.dirname;
export default defineConfig({
  root,
  publicDir: false,
  envDir: false,
  build: {
    manifest: true,
    rolldownOptions: {
      input: { main: resolve(root, 'index.html'), login: resolve(root, 'login.html') },
    },
  },
});
